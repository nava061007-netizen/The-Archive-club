import { getStageRiskLevel } from './stages';
import { StageDefinition, StudentId } from './types';
import { MISSION_VOICE_SCRIPTS, StageVoiceScript } from './voice-scripts';

export type BriefingFocus = 'entry' | 'clue' | 'threats' | 'extract';

export interface BriefingBeat {
  id: string;
  index: number;
  label: string;
  focus: BriefingFocus;
  spokenText: string;
  caption: string;
  durationMs: number;
  startRatio: number;
}

export type MusicMode = 'off' | 'menu' | 'intro' | 'briefing' | 'stealth';
export type MusicThemeId = 'off' | 'menu' | 'intro' | 'briefing' | StudentId | 'rover';

export interface MusicThemeDescriptor {
  themeId: MusicThemeId;
  title: string;
  keyCenter: string;
  baseBpm: number;
  masterLevel: number;
}

export interface MusicProfile {
  mode: MusicMode;
  themeId: MusicThemeId;
  bpm: number;
  stepIntervalMs: number;
  tensionTier: 0 | 1 | 2;
  masterLevel: number;
}

export function getStageVoiceScript(stageId: number): StageVoiceScript {
  return MISSION_VOICE_SCRIPTS[stageId] ?? MISSION_VOICE_SCRIPTS[1];
}

export function buildBriefingBeats(stage: StageDefinition): BriefingBeat[] {
  const risk = getStageRiskLevel(stage);
  const voice = getStageVoiceScript(stage.id);
  const firstStep = stage.objectiveSummary[0] ?? 'Decipher the wing inscription with Arthur.';
  const stealthStep =
    stage.objectiveSummary[1] ?? 'Loop the hallway motion sensors and scout ahead with Leo.';
  const roverOrBreach =
    stage.objectiveSummary[2] ?? 'Deploy Maya’s Mini-Rover through the floor grate to clear hazards.';
  const extractStep =
    stage.objectiveSummary[3] ?? 'Shore the hollow masonry with Marcus and extract the relic intact.';

  return [
    {
      id: `stage-${stage.id}-approach`,
      index: 0,
      label: 'Situation & Entry',
      focus: 'entry',
      spokenText: voice.plainScript,
      caption: `${stage.subtitle} · ${risk.tier} Risk — Entry hatch opens beneath ${stage.location}.`,
      durationMs: 7500,
      startRatio: voice.beatSplits[0],
    },
    {
      id: `stage-${stage.id}-clue`,
      index: 1,
      label: 'Cipher & Sensors',
      focus: 'clue',
      spokenText: voice.plainScript,
      caption: `${firstStep} ${stealthStep}`,
      durationMs: 5500,
      startRatio: voice.beatSplits[1],
    },
    {
      id: `stage-${stage.id}-threats`,
      index: 2,
      label: 'Rover & Threats',
      focus: 'threats',
      spokenText: voice.plainScript,
      caption: `Active hazards: ${stage.hazards.join(' · ')}. ${roverOrBreach}`,
      durationMs: 5500,
      startRatio: voice.beatSplits[2],
    },
    {
      id: `stage-${stage.id}-extract`,
      index: 3,
      label: 'Relic Extraction',
      focus: 'extract',
      spokenText: voice.plainScript,
      caption: `Target: ${stage.artifactName} ($${stage.artifactBaseValue}) — ${extractStep}`,
      durationMs: 5500,
      startRatio: voice.beatSplits[3],
    },
  ];
}

const CHARACTER_THEME_META: Record<Exclude<MusicThemeId, 'off'>, MusicThemeDescriptor> = {
  menu: {
    themeId: 'menu',
    title: 'Midnight Lantern Waltz',
    keyCenter: 'F Major / D Minor',
    baseBpm: 86,
    masterLevel: 0.78,
  },
  intro: {
    themeId: 'intro',
    title: 'Archive Crew Overture',
    keyCenter: 'F Major / D Minor',
    baseBpm: 88,
    masterLevel: 0.8,
  },
  briefing: {
    themeId: 'briefing',
    title: 'Dossier Tape Underscore',
    keyCenter: 'D Dorian',
    baseBpm: 74,
    masterLevel: 0.52,
  },
  history: {
    themeId: 'history',
    title: 'Arthur · Parchment Harpsichord',
    keyCenter: 'D Minor',
    baseBpm: 90,
    masterLevel: 0.74,
  },
  engineer: {
    themeId: 'engineer',
    title: 'Marcus · Ironwork & Warm Brass',
    keyCenter: 'G Dorian',
    baseBpm: 94,
    masterLevel: 0.76,
  },
  scout: {
    themeId: 'scout',
    title: 'Leo · Rooftop Pizzicato & Bass',
    keyCenter: 'E Minor',
    baseBpm: 106,
    masterLevel: 0.75,
  },
  tech: {
    themeId: 'tech',
    title: 'Maya · Analog Rhodes Telemetry',
    keyCenter: 'C Dorian',
    baseBpm: 98,
    masterLevel: 0.74,
  },
  rover: {
    themeId: 'rover',
    title: 'Mini-Rover · Micro-Circuit Arpeggio',
    keyCenter: 'C Mixolydian',
    baseBpm: 112,
    masterLevel: 0.76,
  },
};

export function getCharacterMusicTheme(
  mode: MusicMode,
  activeStudent: StudentId = 'history',
  roverActive = false
): MusicThemeDescriptor | null {
  if (mode === 'off') return null;
  if (mode === 'menu') return CHARACTER_THEME_META.menu;
  if (mode === 'intro') return CHARACTER_THEME_META.intro;
  if (mode === 'briefing') return CHARACTER_THEME_META.briefing;
  if (roverActive && activeStudent === 'tech') return CHARACTER_THEME_META.rover;
  return CHARACTER_THEME_META[activeStudent] ?? CHARACTER_THEME_META.history;
}

export function getMusicProfile(
  mode: MusicMode,
  heat: number,
  activeStudent: StudentId = 'history',
  roverActive = false
): MusicProfile {
  const clampedHeat = Math.max(0, Math.min(100, Math.round(heat)));
  const theme = getCharacterMusicTheme(mode, activeStudent, roverActive);
  if (!theme) {
    return {
      mode,
      themeId: 'off',
      bpm: 0,
      stepIntervalMs: 0,
      tensionTier: 0,
      masterLevel: 0,
    };
  }

  if (mode === 'menu' || mode === 'intro' || mode === 'briefing') {
    return {
      mode,
      themeId: theme.themeId,
      bpm: theme.baseBpm,
      stepIntervalMs: Math.round((60 / theme.baseBpm / 2) * 1000),
      tensionTier: 0,
      masterLevel: theme.masterLevel,
    };
  }

  // Stealth gameplay mode blends character personality tempo with Campus Heat escalation
  const tensionTier: 0 | 1 | 2 = clampedHeat >= 70 ? 2 : clampedHeat >= 30 ? 1 : 0;
  const heatBpmOffset = tensionTier === 2 ? 18 : tensionTier === 1 ? 8 : 0;
  const bpm = theme.baseBpm + heatBpmOffset;
  return {
    mode,
    themeId: theme.themeId,
    bpm,
    stepIntervalMs: Math.round((60 / bpm / 2) * 1000),
    tensionTier,
    masterLevel: tensionTier === 2 ? 0.84 : theme.masterLevel,
  };
}
