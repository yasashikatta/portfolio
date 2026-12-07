export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  audioSrc: string;
  coverSrc: string;
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'highway-driving-car',
    title: 'Highway Driving Car',
    artist: 'etsuco',
    audioSrc: encodeURI('/source/Music/etsuco - Highway Driving Car.mp3'),
    coverSrc: encodeURI('/source/Music/etsuco - Highway Driving Car.jpg'),
  },
  {
    id: 'not-in-the-mood',
    title: '気分じゃないの (Not In The Mood)',
    artist: '宇多田ヒカル',
    audioSrc: encodeURI('/source/Music/宇多田ヒカル - 気分じゃないの (Not In The Mood).mp3'),
    coverSrc: encodeURI('/source/Music/宇多田ヒカル - 気分じゃないの (Not In The Mood).jpg'),
  },
  {
    id: 'tuo-fei-lun',
    title: '陀飞轮',
    artist: '陈奕迅',
    audioSrc: encodeURI('/source/Music/陈奕迅 - 陀飞轮.mp3'),
    coverSrc: encodeURI('/source/Music/陈奕迅 - 陀飞轮.jpg'),
  },
];
