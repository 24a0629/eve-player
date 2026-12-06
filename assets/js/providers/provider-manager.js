export class ProviderManager {
  #providers = new Map();
  register(provider){ if(!provider?.name) throw new TypeError("Provider must have a name"); if(this.#providers.has(provider.name)) throw new Error(`Provider already registered: ${provider.name}`); this.#providers.set(provider.name,provider); return provider; }
  get(name){ const p=this.#providers.get(name); if(!p) throw new Error(`Unknown provider: ${name}`); return p; }
  has(name){ return this.#providers.has(name); }
  list(){ return [...this.#providers.values()].map(p=>({name:p.name,ready:p.ready,capabilities:p.capabilities})); }
  async destroyAll(){ await Promise.allSettled([...this.#providers.values()].map(p=>p.destroy())); }
}
