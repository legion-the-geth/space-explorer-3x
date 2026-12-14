import { cloudMap, iceMap } from './surfaces';

self.onmessage = ({ data }: MessageEvent<{ giant: string; ice: string }>) => {
  const clouds = cloudMap(data.giant, 3072);
  const ice = iceMap(data.ice, 2048);
  self.postMessage(
    { clouds, ice },
    { transfer: [clouds.buffer, ice.color.buffer, ice.detail.buffer] }
  );
};
