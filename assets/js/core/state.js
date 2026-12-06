export function createAppState(){
  return {
    lifecycle:"starting",
    library:{tracks:[],loaded:false},
    playback:{status:"idle",currentTrackId:null,provider:null,queue:[],repeatMode:"off",shuffleEnabled:false},
    migration:{status:"not-started",sourceVersion:null},
    errors:[]
  };
}
