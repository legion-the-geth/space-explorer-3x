import { oceanMap } from '../ocean';

self.onmessage = ({ data: seed }: MessageEvent<string>) => {
  const map = oceanMap(seed, 2048);
  self.postMessage(map, { transfer: [map.buffer] });
};
