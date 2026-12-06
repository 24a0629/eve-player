import {ProviderBase} from "./provider-base.js";
// NicoNico embed control protocol is not treated as stable until verified against current player behavior.
export class NicoNicoProvider extends ProviderBase {
  constructor(){super("niconico");}
  async initialize(){throw new Error("ニコニコ動画の操作仕様は実機検証待ちです。現段階では再生できません。");}
}
