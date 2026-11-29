import { STUDENT_ORDER, STUDENT_PROFILES } from './stages';
import { StudentId } from './types';
import { INTRO_VOICE_SCRIPT } from './voice-scripts';

export const COVER_KEYART_URL = '/src/assets/images/cover_archive_keyart_1795961399142.jpg';

export const CHARACTER_PORTRAITS: Record<StudentId, string> = {
  history: '/src/assets/images/char_arthur_portrait_1795961398540.jpg',
  engineer: '/src/assets/images/char_marcus_portrait_1795961399146.jpg',
  scout: '/src/assets/images/char_leo_portrait_1795961399379.jpg',
  tech: '/src/assets/images/char_maya_portrait_1795961399208.jpg',
};

export interface IntroClipBeat {
  id: string;
  index: number;
  studentId: StudentId | 'crew';
  name: string;
  roleTitle: string;
  major: string;
  toolName: string;
  toolDesc: string;
  specialName: string;
  specialDesc: string;
  keyHint: string;
  accentColor: string;
  caption: string;
  portraitUrl: string;
  startRatio: number;
}

export function buildIntroClipBeats(): IntroClipBeat[] {
  const splits = INTRO_VOICE_SCRIPT.beatSplits;

  const squadBeats: IntroClipBeat[] = STUDENT_ORDER.map((id, idx) => {
    const profile = STUDENT_PROFILES[id];
    const roleNumber = idx + 1;
    const captionMap: Record<StudentId, string> = {
      history:
        'Deciphers Latin stonework clues and uses Press Pass credentials to defuse guard suspicion.',
      engineer:
        'Scans hollow masonry, picks padlocks silently, and shuts down pressurized steam valves.',
      scout:
        'Threads tight maintenance vents, loops sweeping sensors, and lures patrols with wind-up decoys.',
      tech:
        'Pilots her tracked Mini-Rover beneath locked floor grates and steadies fragile artifacts.',
    };

    return {
      id: `intro-${id}`,
      index: roleNumber,
      studentId: id,
      name: profile.name,
      roleTitle: profile.roleTitle,
      major: profile.major,
      toolName: profile.toolName,
      toolDesc: profile.toolDesc,
      specialName: profile.specialName,
      specialDesc: profile.specialDesc,
      keyHint: `[${profile.slot}]`,
      accentColor: profile.accentColor,
      caption: captionMap[id],
      portraitUrl: CHARACTER_PORTRAITS[id],
      startRatio: splits[roleNumber],
    };
  });

  return [
    {
      id: 'intro-crew',
      index: 0,
      studentId: 'crew',
      name: 'The Archive Club',
      roleTitle: 'Midnight Retrieval Crew',
      major: 'Six Sealed Campus Wings',
      toolName: 'Four Coordinated Specialists',
      toolDesc: 'Switch effortlessly between students at any time with keys 1–4.',
      specialName: 'Squad Follow [F]',
      specialDesc: 'Move as one silent team or split up to solve multi-wing locks.',
      keyHint: '[1–4]',
      accentColor: '#d4a259',
      caption:
        'When the campus curfew bell fades at midnight, four students slip beneath the cobblestones to save forgotten university history.',
      portraitUrl: COVER_KEYART_URL,
      startRatio: splits[0],
    },
    ...squadBeats,
  ];
}

export function getIntroBeatAtRatio(beats: IntroClipBeat[], ratio: number): number {
  const clamped = Math.max(0, Math.min(1, ratio));
  for (let i = beats.length - 1; i >= 0; i--) {
    if (clamped >= beats[i].startRatio) {
      return i;
    }
  }
  return 0;
}
