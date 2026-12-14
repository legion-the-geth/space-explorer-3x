import { oceanMap, slopeVolume } from '../ocean';
import { weatherMap } from '../oceanWeather';

self.onmessage = ({ data: seed }: MessageEvent<string>) => {
  const map = oceanMap(seed, 2048);
  const slopes = slopeVolume(seed);
  const weather = weatherMap(seed, 2048);
  self.postMessage(
    { map, slopes, weather },
    { transfer: [map.buffer, slopes.buffer, weather.bytes.buffer] }
  );
};
