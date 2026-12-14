import { studyMap, type IceMode } from './study';
self.onmessage = ({ data: { seed, mode } }: MessageEvent<{ seed: string; mode: IceMode }>) => {
  const result = studyMap(seed, 2048, mode);
  self.postMessage(result, { transfer: [result.color.buffer, result.detail.buffer] });
};
