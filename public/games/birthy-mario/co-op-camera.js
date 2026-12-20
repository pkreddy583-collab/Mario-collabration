// Render-only co-op framing. A fixed wider lens avoids zoom breathing and
// preserves all world coordinates, collisions and character abilities.
export const COOP_ZOOM = .85;
export const coopZoomForPlayers = n => n>=4?.73:n===3?.79:n===2?COOP_ZOOM:1;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function coopView(cameraZoom, width, height, ground) {
 const zoom = Math.max(.65, Math.min(1, cameraZoom));
 return {zoom, width:width/zoom, height:height/zoom, ground:ground/zoom,
  offsetY:ground/zoom-ground};
}
export function coopCameraStep(current,left,right,width,dt) {
 const mid=(left+right)/2;
 // Let characters move around within the view instead of dragging the
 // background on every individual gesture or minor change of direction.
 const min=mid-width*.52,max=mid-width*.37;
 let target=clamp(current,min,max);
 const fitLeft=right-width*.84,fitRight=left-width*.115;
 if(fitLeft<=fitRight)target=clamp(target,fitLeft,fitRight);
 else target=mid-width*.475;
 target=Math.max(0,target);
 const step=Math.max(0,Math.min(.12,dt));
 const delta=(target-current)*(1-Math.exp(-step*3.6));
 return Math.max(0,current+clamp(delta,-width*.85*step,width*.85*step));
}
export function coopSpreadFactor(distance,width){
 const limit=Math.max(width*.69,260),ramp=Math.max(width*.13,65);
 return clamp((limit-distance)/ramp,0,1);
}
