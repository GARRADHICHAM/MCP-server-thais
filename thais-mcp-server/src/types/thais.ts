

export interface ThaisConfig {
  name: string;
  address: string;
  postcode: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  currency: string;
}

export interface RoomType {
  id: number;
  label: string;
  nb_persons_min: number;
  nb_persons_max: number;
  description: string;
  pictures: string[];
  subject_to_pricing?: boolean;
  public?: boolean;
  color?: string;
}

export interface Room {
  id: number;
  label: string;
  nb_persons_max: number;
  room_type_id: number;
  rank: number;
  stage: string;
  visible: boolean;
  real: boolean;
  picture_url?: string;
  pictures: string[];
  room_type?: RoomType;
}

export interface Availability {
  id: number | null;
  created_at: string;
  date: string;
  room_type_id: number;
  availability: number;
  source: string;
  user: string;
  ack_at: string | null;
  archived: boolean;
}

export interface Rate {
  id: number;
  label: string;
  description: string;
  rate_per_person: boolean;
  nb_persons_min: number;
  nb_persons_max: number;
  nb_adults_min: number;
  nb_adults_max: number;
  nb_days_for_lastminute: number;
  nb_days_for_earlybooking: number;
  nb_days_for_free_cancelation: number | null;
  deposit_rate_computed: number;
  packages: Package[];
}

export interface Package {
  id: number;
  article_id: number;
  age_range_id: number;
  quantity: number;
  per_day: boolean;
  first_day: boolean;
  last_day: boolean;
  per_person: boolean;
}

export interface Civility {
  id: number;
  label: string;
  rank: number;
  deleted?: boolean;
}

export interface Language {
  id: number;
  code: string;
  label: string;
}

export interface Country {
  id: number;
  label: string;
  iso2: string;
  iso3: string;
  num_insee: string;
  default_language_id: number;
}

export interface Customer {
  id?: number;
  civility_id: number;
  lastname: string;
  firstname: string;
  email: string;
  phone?: string;
  cellphone?: string;
  postcode?: string;
  city?: string;
  country_id?: number | string;
  address?: string;
  address2?: string;
  birthdate?: string;
  nationality_id?: number | string;
  language_id?: number;
  company?: string;
  characteristics?: string;
  warning?: boolean;
  unwanted?: boolean;
  travel_card?: string;
  customer_group_id?: number;
  customer_category_id?: number;
  customer_origin_id?: number;
  customer_company_id?: number;
  satisfaction_rating?: number;
  contact_channel?: string;
  auto_email?: boolean;
  gdpr_accepted_at?: string | null;
  vat_number?: string;
}

export interface Reservation {
  id?: number;
  arrival_date: string;
  departure_date: string;
  nb_adults: number;
  nb_children?: number;
  nb_infants?: number;
  customer: Customer;
  room_type_id: number;
  rate_id?: number;
  status?: string;
  comments?: string;
  channel_origin?: string;
}

export interface AuthResponse {
  token: string;
}

export interface ApiError {
  reason?: string;
  message?: string;
  error?: string;
}

// Types pour les paramètres des tools
export interface CheckAvailabilityParams {
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
}

export interface GetRoomDetailsParams {
  roomTypeId: number;
}

export interface GetRatesParams {
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
}

export interface CreateReservationParams {
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
  roomTypeId: number;
  rateId?: number;
  customer: {
    civility: string;
    lastname: string;
    firstname: string;
    email: string;
    phone?: string;
    country?: string;
  };
  comments?: string;
}