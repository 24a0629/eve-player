export async function startApplication({state,events,storage,loadLibrary}){
  try{const tracks=await loadLibrary();state.library={tracks,loaded:true};state.lifecycle="ready";events.emit("app:ready",{trackCount:tracks.length});return true;}
  catch(error){state.lifecycle="error";state.errors.push(String(error));events.emit("app:error",error);storage;return false;}
}
