import {ProviderBase} from "./provider-base.js";
// Adapter placeholder: iframe/postMessage behavior requires browser runtime verification.
export class NicoNicoProvider extends ProviderBase {
  constructor(){super("niconico");}
  async initialize(){throw new Error("NicoNico adapter is not implemented in this foundation build.");}
}
