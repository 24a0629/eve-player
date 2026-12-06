import {ProviderBase} from "./provider-base.js";
// Adapter placeholder: official IFrame API integration is intentionally not claimed yet.
export class YouTubeProvider extends ProviderBase {
  constructor(){super("youtube");}
  async initialize(){throw new Error("YouTube adapter is not implemented in this foundation build.");}
}
