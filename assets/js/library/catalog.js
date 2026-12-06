export class Catalog {
  constructor(tracks=[]){this.tracks=tracks;this.byId=new Map(tracks.map(t=>[String(t.id),t]));}
  search(query=''){
    const q=String(query).trim().toLocaleLowerCase('ja');
    if(!q)return [...this.tracks];
    return this.tracks.filter(t=>`${t.title??''} ${t.category??''} ${t.id??''}`.toLocaleLowerCase('ja').includes(q));
  }
  get(id){return this.byId.get(String(id))??null;}
  get count(){return this.tracks.length;}
}
