export type Gender = 'male' | 'female' | 'other';
export type SwipeDirection = 'like' | 'dislike';

export interface UserLocation {
  latitude: number;
  longitude: number;
}

export interface UserPreferences {
  interested_in: Gender[];
  age_min: number;
  age_max: number;
  max_distance_km: number;
}

export interface Profile {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  bio: string;
  photos: string[];
  location: UserLocation | null;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface Swipe {
  id: string;
  swiper_id: string;
  swiped_id: string;
  direction: SwipeDirection;
  created_at: string;
}

export interface Match {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
  profile?: Profile;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface DailyLimit {
  user_id: string;
  date: string;
  count: number;
}
