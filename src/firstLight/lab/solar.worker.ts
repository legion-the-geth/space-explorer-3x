import { granulation } from './solarField';

self.onmessage = ({ data }: MessageEvent<string>) => {
  const bytes = granulation(data);
  self.postMessage(bytes, { transfer: [bytes.buffer] });
};
