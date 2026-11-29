import { getStageRiskLevel } from './stages';
import { StageDefinition } from './types';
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

export type MusicMode = 'off' | 'menu' | 'briefing' | 'stealth';

export interface MusicProfile {
  mode: MusicMode;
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

export function getMusicProfile(mode: MusicMode, heat: number): MusicProfile {
  const clampedHeat = Math.max(0, Math.min(100, Math.round(heat)));
  if (mode === 'off') {
    return {
      mode,
      bpm: 0,
      stepIntervalMs: 0,
      tensionTier: 0,
      masterLevel: 0,
    };
  }

  if (mode === 'menu') {
    const bpm = 82;
    return {
      mode,
      bpm,
      stepIntervalMs: Math.round((60 / bpm / 2) * 1000),
      tensionTier: 0,
      masterLevel: 0.72,
    };
  }

  if (mode === 'briefing') {
    const bpm = 76;
    return {
      mode,
      bpm,
      stepIntervalMs: Math.round((60 / bpm / 2) * 1000),
      tensionTier: 0,
      masterLevel: 0.54,
    };
  }

  // Stealth gameplay mode adapts smoothly to Campus Heat
  const tensionTier: 0 | 1 | 2 = clampedHeat >= 70 ? 2 : clampedHeat >= 30 ? 1 : 0;
  const bpm = tensionTier === 2 ? 116 : tensionTier === 1 ? 104 : 94;
  return {
    mode,
    bpm,
    stepIntervalMs: Math.round((60 / bpm / 2) * 1000),
    tensionTier,
    masterLevel: tensionTier === 2 ? 0.84 : 0.74,
  };
}
