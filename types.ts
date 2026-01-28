export enum AppStep {
  Landing = 0,
  ReviewSlides = 1,
  ScriptConfig = 2,
  ScriptEditor = 3,
  Sync = 4,
  Export = 5,
}

export enum Audience {
  Elementary = '초등학생',
  HighSchool = '중/고등학생',
  University = '대학생',
  Expert = '전문가',
  Senior = '시니어',
  Direct = '직접 입력',
}

export enum ScriptLength {
  Short = '짧게 (슬라이드당 약 30초)',
  Medium = '보통 (슬라이드당 약 1분)',
  Long = '길게 (슬라이드당 약 2분)',
}

export type Voice = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export enum Speed {
  Slow = 'Slow',
  Normal = 'Normal',
  Fast = 'Fast',
}

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number; // Base size for 1080p
  textColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
}

export interface Slide {
  id: string;
  pageNumber: number;
  imageUrl: string;
  status: 'Processing' | 'Ready' | 'Selected';
  script?: string;
  title?: string;
  audioData?: string | null; // Base64 audio string
}

export interface ProjectState {
  slides: Slide[];
  audience: Audience;
  length: ScriptLength;
  voice: Voice;
  speed: Speed;
  subtitleStyle: SubtitleStyle;
  isProcessing: boolean;
  currentSlideId: string | null;
}