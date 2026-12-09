export interface DashboardStats {
  total_users: number;
  total_places: number;
  pending_places: number;
  total_posts: number;
  total_reviews: number;
  pending_reports: number;
}

export interface PlaceItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address?: string;
  latitude: number;
  longitude: number;
  is_featured: boolean;
  is_hidden_gem: boolean;
  is_weekend_pick: boolean;
  cover_image_url?: string | null;
  district: { id: string; name: string };
  category: { id: string; name: string };
  verification_status: string;
  rating_avg: number;
  review_count: number;
}

export interface AdminPlaceItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  category_name: string | null;
  district_name: string | null;
  is_featured: boolean;
  is_hidden_gem: boolean;
  is_weekend_pick: boolean;
}

export interface ReportItem {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: string;
  created_at: string;
}

export interface OptionItem {
  id: string;
  name: string;
}
