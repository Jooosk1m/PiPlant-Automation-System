
export enum HealthStatus {
  HEALTHY = 'Healthy',
  NUTRIENT_DEFICIENCY = 'Nutrient Deficiency',
  DISEASE = 'Disease',
  STRESS = 'Stress',
  UNKNOWN = 'Unknown'
}

export interface ColorAnalysis {
  dominantColor: string;
  chlorophyllEstimate: number; // 0-100
  yellowingFactor: number; // 0-100
  browningFactor: number; // 0-100
}

export interface Recommendation {
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  category: 'Watering' | 'Fertilization' | 'Environment' | 'Pest Control';
}

export interface DailyHeight {
  day: number;
  value: number;
}

export interface AnalysisResult {
  id: string;
  timestamp: number;
  imageUrl: string;
  status: HealthStatus;
  confidence: number;
  plantType?: string;
  scientificName?: string;
  family?: string;
  analysis: string;
  colorData: ColorAnalysis;
  recommendations: Recommendation[];
  plantNickname?: string; // User-defined name for tracking
  vigorScore: number; // 0-100% computed overall health
  insectCount: number; // Count of visible insects/pests
  plantingDate?: number; // Timestamp of when it was planted
  currentHeight?: number; // Height in cm
  growthRate?: number; // Computed cm/week
  dailyHeights?: DailyHeight[]; // Array of height measurements per day
}

export interface PlantIssue {
  id: string;
  name: string;
  category: string;
  symptoms: string[];
  causes: string;
  treatment: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export type MLModel = 'general_health' | 'pest_detect' | 'crop_specialist' | 'nutri_mapper';

export interface SensorData {
  temperature: number;
  humidity: number;
  lux: number;
  soilMoisture: number;
}
