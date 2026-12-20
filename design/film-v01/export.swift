// Offline Metal renderer for Dividend Watch. Frame times are locked to a 60Hz timeline.
import Foundation
import Metal
import MetalKit

let args=CommandLine.arguments
let width=Int(args[1])!,height=width*5/8,samples=Int(args[2])!
let ids=args.count>3 ? args[3].split(separator:",").map{Int($0)!} : Array(0..<1200)
let device=MTLCreateSystemDefaultDevice()!
let source=try String(contentsOfFile:"reel.metal",encoding:.utf8).replacingOccurrences(of:"#include \"maps.h\"",with:try String(contentsOfFile:"build/maps.h",encoding:.utf8))
let options=MTLCompileOptions()
let pipe:MTLComputePipelineState
do {
  let lib=try device.makeLibrary(source:source,options:options)
  pipe=try device.makeComputePipelineState(function:lib.makeFunction(name:"shoot")!)
} catch {FileHandle.standardError.write(Data((error.localizedDescription+"\n").utf8));exit(1)}
let queue=device.makeCommandQueue()!, loader=MTKTextureLoader(device:device)
let maps=try ["build/type","build/metal","build/sprout","desktop","detail","../keyframes/screen"].map{
   try loader.newTexture(URL:URL(fileURLWithPath:$0+".png"),options:[.SRGB:false,.origin:MTKTextureLoader.Origin.topLeft,.generateMipmaps:true])
}
let count=width*height*4
let start=Date()
let buffers=(0...2).map{_ in device.makeBuffer(length:count,options:.storageModeShared)!}
var jobs=[MTLCommandBuffer]()
func emit(_ ix:Int){
 let cmd=jobs.removeFirst();cmd.waitUntilCompleted()
 if let e=cmd.error {fatalError(e.localizedDescription)}
 FileHandle.standardOutput.write(Data(bytesNoCopy:buffers[ix%3].contents(),count:count,deallocator:.none))
 if ix%120==0 {FileHandle.standardError.write(Data("Frame \(ix)   \(Date().timeIntervalSince(start)) s\n".utf8))}
}
for (ix,i) in ids.enumerated(){
 autoreleasepool {
  if ix>=3 {emit(ix-3)}
  let cmd=queue.makeCommandBuffer()!,enc=cmd.makeComputeCommandEncoder()!
  var params=SIMD4<UInt32>(UInt32(width),UInt32(height),UInt32(i),UInt32(samples))
  enc.setComputePipelineState(pipe)
  enc.setBytes(&params,length:16,index:0)
  enc.setBuffer(buffers[ix%3],offset:0,index:1)
  enc.setTextures(maps,range:0..<maps.count)
  enc.dispatchThreads(MTLSize(width:width,height:height,depth:1),threadsPerThreadgroup:MTLSize(width:16,height:8,depth:1))
  enc.endEncoding();cmd.commit();jobs.append(cmd)
 }
}
while !jobs.isEmpty {emit(ids.count-jobs.count)}
