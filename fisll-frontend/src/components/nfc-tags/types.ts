export type TagType = 'reel' | 'game' | 'challenge' | 'profile' | 'badges' | 'xp' | 'subtitles';

export enum TARGET_TYPE {
  REEL = 'reel',
  GAME = 'game',
  CHALLENGE = 'challenge',
  PROFILE = 'profile',
  BADGE = 'badges',
  XP = 'xp',
  SUBTITLE = 'subtitles'
}

export type NfcTag = {
  id: string;
  token: string;
  tag_uid?: string;
  type: TagType;
  target_type: TagType;
  target_id: string;
  target_name?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  last_tapped_at?: string | null;
  total_taps?: number;
  reel: any;
  course: any;
  challenge: any;
  profile: any;
  badge: any;
  xp: any;
  subtitle: any
};