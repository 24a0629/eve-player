export class ProviderManager {
  #providers=new Map();
  register(provider){if(this.#providers.has(provider.name))throw new Error(`Provider already registered: ${provider.name}`);this.#providers.set(provider.name,provider);}
  get(name){const provider=this.#providers.get(name);if(!provider)throw new Error(`Unknown provider: ${name}`);return provider;}
  has(name){return this.#providers.has(name);}
  list(){return [...this.#providers.keys()];}
}
