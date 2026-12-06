export class QueueStore {
  #items=[];
  constructor({onChange=()=>{}}={}){this.onChange=onChange;}
  get items(){return [...this.#items];}
  add(track){if(!track?.id)return false;this.#items.push(track);this.#notify();return true;}
  remove(index){if(!Number.isInteger(index)||index<0||index>=this.#items.length)return false;this.#items.splice(index,1);this.#notify();return true;}
  move(from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=this.#items.length||to>=this.#items.length)return false;const [item]=this.#items.splice(from,1);this.#items.splice(to,0,item);this.#notify();return true;}
  clear(){this.#items=[];this.#notify();}
  #notify(){this.onChange(this.items);}
}
