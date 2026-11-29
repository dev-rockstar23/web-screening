export type VideoStatus = "queued" | "downloading" | "ready" | "error";
export type JobStatus = "pending" | "downloading" | "completed" | "error";

export interface SubtitleTrack {
  lang: string;
  label: string;
  path: string;
  url?: string; // signed URL, populated client-side
}

export interface User {
  id: string;
  username: string;
  created_at: string;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  host_user_id: string | null;
  current_video_id: string | null;
  created_at: string;
}

export interface RoomMember {
  room_id: string;
  user_id: string;
  joined_at: string;
}

export interface Video {
  id: string;
  title: string;
  url_source: string;
  storage_path: string | null;
  duration: number | null;
  thumbnail_url: string | null;
  subtitles: SubtitleTrack[];
  status: VideoStatus;
  error_msg: string | null;
  created_by: string | null;
  created_at: string;
}

export interface DownloadJob {
  id: string;
  video_id: string;
  status: JobStatus;
  error_msg: string | null;
  progress: number;
  created_at: string;
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: Omit<User, "created_at"> & { created_at?: string };
        Update: Partial<User>;
      };
      rooms: {
        Row: Room;
        Insert: Omit<Room, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Room>;
      };
      room_members: {
        Row: RoomMember;
        Insert: RoomMember;
        Update: Partial<RoomMember>;
      };
      videos: {
        Row: Video;
        Insert: Omit<Video, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Video>;
      };
      download_jobs: {
        Row: DownloadJob;
        Insert: Omit<DownloadJob, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<DownloadJob>;
      };
    };
  };
};
