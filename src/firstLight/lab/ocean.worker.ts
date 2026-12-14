import { oceanMap, slopeVolume } from '../ocean';

self.onmessage = ({ data: seed }: MessageEvent<string>) => {
  const map = oceanMap(seed, 2048);
  const slopes = slopeVolume(seed);
  self.postMessage({ map, slopes }, { transfer: [map.buffer, slopes.buffer] });
};
