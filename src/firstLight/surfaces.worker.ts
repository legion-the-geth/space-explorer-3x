import { cloudMap, moonMap } from './surfaces';

self.onmessage = ({ data }: MessageEvent<{ giant: string; ice: string }>) => {
  const clouds = cloudMap(data.giant, 3072);
  const ice = moonMap(data.ice, 2048);
  self.postMessage(
    { clouds, ice },
    { transfer: [clouds.color.buffer, clouds.decks.buffer, ice.color.buffer, ice.detail.buffer] }
  );
};
