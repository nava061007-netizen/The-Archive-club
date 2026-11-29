export interface StageVoiceScript {
  stageId: number;
  speakerLabel: string;
  voiceStyle: string;
  ttsScript: string;
  plainScript: string;
  beatSplits: [number, number, number, number];
}

export interface IntroVoiceScript {
  speakerLabel: string;
  voiceStyle: string;
  ttsScript: string;
  plainScript: string;
  beatSplits: [number, number, number, number, number];
}

export const INTRO_VOICE_SCRIPT: IntroVoiceScript = {
  speakerLabel: 'Arthur · Crew Audio Cover',
  voiceStyle:
    'Warm, charismatic young male storyteller welcoming friends to a midnight campus adventure; cinematic yet intimate and relaxed, crisp diction, gentle smile in voice, unhurried natural transitions',
  ttsScript:
    "When the campus curfew bell fades at midnight, four students slip beneath the cobblestones to save the university's forgotten treasures. <breath> First, Arthur Pendelton—our resident historian. With his cipher lens and press credentials, he reads old Latin clues and talks suspicious guards back down. <breath> Next is Marcus Vance from civil engineering. Give him a stud-finder, a shoring jack, and a steady wrench, and he'll open hollow brick walls, pick padlocks, and shut off scalding steam mains. <breath> Moving ahead through the shadows is Leo Sato, our urban scout. Light on his feet, Leo threads narrow vents, loops sweeping cameras, and lures patrols away with wind-up decoys. <breath> And anchoring every recovery is Maya Patel in pre-med and robotics—piloting her tracked Mini-Rover beneath locked floor grates and steadying fragile relics all the way back to daylight. <breath> Four specialists, one crew. Welcome to The Archive Club.",
  plainScript:
    "When the campus curfew bell fades at midnight, four students slip beneath the cobblestones to save the university's forgotten treasures. First, Arthur Pendelton—our resident historian. With his cipher lens and press credentials, he reads old Latin clues and talks suspicious guards back down. Next is Marcus Vance from civil engineering. Give him a stud-finder, a shoring jack, and a steady wrench, and he'll open hollow brick walls, pick padlocks, and shut off scalding steam mains. Moving ahead through the shadows is Leo Sato, our urban scout. Light on his feet, Leo threads narrow vents, loops sweeping cameras, and lures patrols away with wind-up decoys. And anchoring every recovery is Maya Patel in pre-med and robotics—piloting her tracked Mini-Rover beneath locked floor grates and steadying fragile relics all the way back to daylight. Four specialists, one crew. Welcome to The Archive Club.",
  beatSplits: [0, 0.16, 0.37, 0.58, 0.79],
};

export const MISSION_VOICE_SCRIPTS: Record<number, StageVoiceScript> = {
  1: {
    stageId: 1,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Listen close, everyone. <breath> It's just past midnight under North Quad, and the old coal-era steam pipes are finally quieting down. Three weeks in the basement archives paid off—someone bricked up an 1884 brass astrolabe behind the northeast arches. <breath> Keep your voices soft when Janitor Miller makes his rounds. We'll slip down the hatch, check the Latin marker so we know which wall is hollow, loop that hallway sensor, send Maya's rover under the grate to shut off the steam, and wheel the astrolabe out before dawn.",
    plainScript:
      "Listen close, everyone. It's just past midnight under North Quad, and the old coal-era steam pipes are finally quieting down. Three weeks in the basement archives paid off—someone bricked up an 1884 brass astrolabe behind the northeast arches. Keep your voices soft when Janitor Miller makes his rounds. We'll slip down the hatch, check the Latin marker so we know which wall is hollow, loop that hallway sensor, send Maya's rover under the grate to shut off the steam, and wheel the astrolabe out before dawn.",
    beatSplits: [0, 0.27, 0.54, 0.78],
  },
  2: {
    stageId: 2,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Okay, take a slow breath before we climb up to the Science Dome. <breath> Back after the nineteen-oh-two roof fire, the Physics Chair tucked a hand-ground glass lens behind the east brick bulkhead so auctioneers couldn't touch it. <breath> That optical glass is paper-thin, so we can't afford a single bump on the hand-truck. Watch the twin sweeping sensors along the mezzanine, vent the condenser steam with the rover, brace the loose bricks gently, and bring that lens home intact.",
    plainScript:
      "Okay, take a slow breath before we climb up to the Science Dome. Back after the nineteen-oh-two roof fire, the Physics Chair tucked a hand-ground glass lens behind the east brick bulkhead so auctioneers couldn't touch it. That optical glass is paper-thin, so we can't afford a single bump on the hand-truck. Watch the twin sweeping sensors along the mezzanine, vent the condenser steam with the rover, brace the loose bricks gently, and bring that lens home intact.",
    beatSplits: [0, 0.28, 0.56, 0.79],
  },
  3: {
    stageId: 3,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Alright... tonight's the big one beneath Founders Hall. <breath> Word got out, and scouts from the Gilded Quill are already sweeping the catacombs for the 1847 Charter Ledger before the museum can claim it. <breath> Watch every corner—those rival scouts move fast and check every shadow. Toss a wind-up decoy to pull them off the gallery, shut down both vault panels, clear the catwalk steam, and let's bring the true founding ledger home.",
    plainScript:
      "Alright, tonight's the big one beneath Founders Hall. Word got out, and scouts from the Gilded Quill are already sweeping the catacombs for the 1847 Charter Ledger before the museum can claim it. Watch every corner—those rival scouts move fast and check every shadow. Toss a wind-up decoy to pull them off the gallery, shut down both vault panels, clear the catwalk steam, and let's bring the true founding ledger home.",
    beatSplits: [0, 0.27, 0.55, 0.78],
  },
  4: {
    stageId: 4,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Stay low by the stone steps... this cistern beneath the old chapel belltower still holds an inch of cold rainwater on the flagstones. <breath> Down in these flooded arches, someone bricked away an 1872 bronze chime chronograph before the tower bell was recast. <breath> We'll need real teamwork tonight: Leo slips the upper vent to drop those floodgate sensors, while Maya sends her rover under the sump grate to cut the dual steam mains. Once the east arch is shored open, steer carefully around the Gilded Quill courier and wheel that chime safe back up.",
    plainScript:
      "Stay low by the stone steps. This cistern beneath the old chapel belltower still holds an inch of cold rainwater on the flagstones. Down in these flooded arches, someone bricked away an 1872 bronze chime chronograph before the tower bell was recast. We'll need real teamwork tonight: Leo slips the upper vent to drop those floodgate sensors, while Maya sends her rover under the sump grate to cut the dual steam mains. Once the east arch is shored open, steer carefully around the Gilded Quill courier and wheel that chime safe back up.",
    beatSplits: [0, 0.27, 0.56, 0.79],
  },
  5: {
    stageId: 5,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Easy on the gravel path, everyone... moonlight cuts straight through the Victorian glass dome tonight, and every shadow in the conservatory shows. <breath> We're looking for a sealed 1911 amber herbarium case hidden behind the northeast dome wall—and its hand-blown glass jars are impossibly fragile. <breath> Four patrols sweep the iron planters, including a rival botanist guarding the east dome. Use Leo's decoy timers to peel patrols off the center rotunda, let Maya clear both boiler vents via the floor grate, and cradle that amber case like it's spun sugar.",
    plainScript:
      "Easy on the gravel path, everyone. Moonlight cuts straight through the Victorian glass dome tonight, and every shadow in the conservatory shows. We're looking for a sealed 1911 amber herbarium case hidden behind the northeast dome wall—and its hand-blown glass jars are impossibly fragile. Four patrols sweep the iron planters, including a rival botanist guarding the east dome. Use Leo's decoy timers to peel patrols off the center rotunda, let Maya clear both boiler vents via the floor grate, and cradle that amber case like it's spun sugar.",
    beatSplits: [0, 0.28, 0.56, 0.79],
  },
  6: {
    stageId: 6,
    speakerLabel: 'Arthur · Soft Dubbed Brief',
    voiceStyle:
      'Soft-spoken, warm young male narrator speaking gently to close friends late at night; relaxed natural conversational phrasing, warm breathy timbre, calm pacing, never sounding like reading from a document',
    ttsScript:
      "Well, this is it—the restricted 1820 stacks deep below the Grand Library. <breath> Two Gilded Quill teams are already inside hunting for the First-Folio Cipher Codex, and four sweeping sensors lock down every mezzanine crossing. <breath> Don't rush the double seals. Crack the study index first, pair Leo's vent route with Maya's rover below the floorboards to kill the cameras and central steam, then let Marcus shore open both bricked bookcases one by one. Keep someone beside Maya to steady the codex, and let's finish what the founders started.",
    plainScript:
      "Well, this is it—the restricted 1820 stacks deep below the Grand Library. Two Gilded Quill teams are already inside hunting for the First-Folio Cipher Codex, and four sweeping sensors lock down every mezzanine crossing. Don't rush the double seals. Crack the study index first, pair Leo's vent route with Maya's rover below the floorboards to kill the cameras and central steam, then let Marcus shore open both bricked bookcases one by one. Keep someone beside Maya to steady the codex, and let's finish what the founders started.",
    beatSplits: [0, 0.27, 0.56, 0.79],
  },
};
