import { motion, AnimatePresence } from "motion/react";
import { 
  Activity, 
  Target, 
  Utensils, 
  Lightbulb, 
  CheckCircle, 
  ArrowRight, 
  Github, 
  Mail, 
  ShieldCheck, 
  Users, 
  Calendar, 
  GraduationCap,
  ChevronRight,
  Heart,
  Smartphone,
  Eye,
  Mic,
  Database,
  TrendingUp,
  Globe,
  Accessibility,
  Upload,
  Loader2,
  AlertCircle,
  Camera,
  History,
  Trash2,
  Plus,
  X,
  Zap,
  Scan,
  FileText,
  Stethoscope,
  Info,
  RefreshCw,
  Save,
  Coffee,
  Sun,
  Moon,
  Apple,
  Sparkles,
  UserCircle,
  Settings,
  Scale,
  Ruler,
  User,
  Bell,
  Clock,
  Volume2,
  BellRing
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { HealthAssistant } from "./components/HealthAssistant";
import { VoiceAssistant } from "./components/VoiceAssistant";
import { MealInspiration } from "./components/MealInspiration";
import { analyzeFoodImage } from "./services/gemini";
import { GoogleGenAI, Type } from "@google/genai";
import { useState, useRef, useCallback, useEffect } from "react";
import Webcam from "react-webcam";

const objectives = [
  "Maintain optimal blood glucose levels through balanced nutrition.",
  "Allow dynamic adaptation based on real-time patient feedback.",
  "Provide easy-to-follow meal suggestions for cultural dietary practices.",
  "Assist healthcare providers in monitoring patients efficiently.",
  "Enhance adherence to diabetic dietary guidelines to reduce complications."
];

const designThinkingStages = [
  { stage: "Empathize", desc: "Understanding the real needs, motivations, and struggles of diabetic patients through interviews and observation." },
  { stage: "Define", desc: "Transforming insights into a clear problem statement, identifying key user needs like personalized diet plans." },
  { stage: "Ideate", desc: "Brainstorming creative solutions like AI meal recommendations and blood glucose trend interpretation." },
  { stage: "Prototype", desc: "Creating tangible versions like wireframes, AI mockups, and basic chatbots to test ideas quickly." },
  { stage: "Test", desc: "Validating the prototype with users and healthcare professionals to ensure effectiveness and safety." }
];

const futureEnhancements = [
  { title: "Wearable Integration", icon: <Activity className="w-6 h-6" />, desc: "Connecting with smartwatches and CGMs for real-time health data tracking." },
  { title: "Image Recognition", icon: <Eye className="w-6 h-6" />, desc: "AI vision models to identify food items and estimate portion sizes from photos." },
  { title: "Voice Assistance", icon: <Mic className="w-6 h-6" />, desc: "Hands-free meal logging and guidance for elderly or visually impaired users." },
  { title: "Expanded Database", icon: <Database className="w-6 h-6" />, desc: "Including larger region-specific Indian and international food databases." },
  { title: "Predictive Modeling", icon: <TrendingUp className="w-6 h-6" />, desc: "ML models to predict post-meal glucose spikes and hypoglycemia risks." },
  { title: "Doctor Portal", icon: <ShieldCheck className="w-6 h-6" />, desc: "Professional dashboard for healthcare providers to monitor patient reports." },
  { title: "Habit Coaching", icon: <Users className="w-6 h-6" />, desc: "AI-driven behavioral insights and motivation messages for lifestyle change." },
  { title: "Multi-language Support", icon: <Globe className="w-6 h-6" />, desc: "Adding accessibility features and support for multiple regional languages." }
];

const chartData = [
  { name: 'Breakfast', calories: 450, carbs: 45 },
  { name: 'Lunch', calories: 600, carbs: 60 },
  { name: 'Snack', calories: 150, carbs: 15 },
  { name: 'Dinner', calories: 500, carbs: 45 },
  { name: 'Snack 2', calories: 100, carbs: 10 },
];

const COLORS = ['#007BFF', '#28A745', '#007BFF', '#28A745', '#007BFF'];

interface FoodAnalysis {
  id: string;
  timestamp: number;
  foodName: string;
  calories: number;
  carbs: number;
  protein: number;
  fats: number;
  glycemicIndex: number;
  suitability: string;
  recommendation: string;
  image: string;
}

interface RetinopathyAnalysis {
  id: string;
  timestamp: number;
  severity: 'No DR' | 'Mild' | 'Moderate' | 'Severe' | 'Proliferative';
  riskScore: number; // 0-100
  findings: string[];
  recommendation: string;
  image: string;
  confidence: number;
}

interface Meal {
  id: string;
  type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  name: string;
  calories: number;
  carbs: number;
  protein: number;
  fats: number;
  giScore: number;
  description: string;
}

interface DailyPlan {
  id: string;
  date: string;
  meals: Meal[];
  totalCalories: number;
  totalCarbs: number;
}

interface UserProfile {
  age: number;
  gender: 'male' | 'female' | 'other';
  weight: number;
  height: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'very' | 'extra';
  diabetesType: 'Type 1' | 'Type 2' | 'Pre-diabetic' | 'Gestational';
  allergies: string;
  preferences: string;
  bmi: number;
  dailyCalorieNeeds: number;
}

interface Reminder {
  id: string;
  time: string; // HH:mm
  label: string;
  type: 'meal' | 'glucose' | 'medication';
  enabled: boolean;
}

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [history, setHistory] = useState<FoodAnalysis[]>([]);
  
  const [retinoImage, setRetinoImage] = useState<string | null>(null);
  const [retinoAnalysis, setRetinoAnalysis] = useState<RetinopathyAnalysis | null>(null);
  const [retinoHistory, setRetinoHistory] = useState<RetinopathyAnalysis[]>([]);

  const [currentPlan, setCurrentPlan] = useState<DailyPlan | null>(null);
  const [savedPlans, setSavedPlans] = useState<DailyPlan[]>([]);
  const [planLoading, setPlanLoading] = useState(false);
  const [swapLoading, setSwapLoading] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  
  const [profileForm, setProfileForm] = useState({
    age: 30,
    gender: 'male' as const,
    weight: 70,
    height: 170,
    activityLevel: 'moderate' as const,
    diabetesType: 'Type 2' as const,
    allergies: '',
    preferences: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [retinoLoading, setRetinoLoading] = useState(false);

  // Notification logic
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  const sendNotification = (title: string, body: string) => {
    if (notificationPermission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    } else {
      // Fallback for UI
      console.log(`Notification: ${title} - ${body}`);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      reminders.forEach(reminder => {
        if (reminder.enabled && reminder.time === currentTime && now.getSeconds() === 0) {
          sendNotification(
            reminder.type === 'glucose' ? 'Blood Glucose Check' : 'Meal Time Reminder',
            `It's time for your ${reminder.label}!`
          );
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [reminders, notificationPermission]);
  const [error, setError] = useState<string | null>(null);
  const [retinoError, setRetinoError] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const [showCamera, setShowCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const retinoInputRef = useRef<HTMLInputElement>(null);
  const webcamRef = useRef<Webcam>(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImage(imageSrc);
      setShowCamera(false);
      setAnalysis(null);
      setError(null);
    }
  }, [webcamRef]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setAnalysis(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeFood = async () => {
    if (!image) return;

    setLoading(true);
    setError(null);

    try {
      const result = await analyzeFoodImage(image);
      
      const newEntry: FoodAnalysis = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        foodName: result.foodName || "Unknown Food",
        calories: result.calories || 0,
        carbs: result.carbs || 0,
        protein: result.protein || 0,
        fats: result.fats || 0,
        glycemicIndex: result.glycemicIndex || 50,
        suitability: result.glycemicIndex < 55 ? "Low" : result.glycemicIndex < 70 ? "Medium" : "High",
        recommendation: result.description || "No recommendation provided.",
        image: image
      };
      setAnalysis(newEntry);
      setHistory(prev => [newEntry, ...prev]);
    } catch (err) {
      console.error(err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const deleteRetinoItem = (id: string) => {
    setRetinoHistory(prev => prev.filter(item => item.id !== id));
  };

  const handleRetinoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setRetinoImage(reader.result as string);
        setRetinoAnalysis(null);
        setRetinoError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeRetinopathy = async () => {
    if (!retinoImage) return;

    setRetinoLoading(true);
    setRetinoError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const base64Data = retinoImage.split(',')[1];

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data,
                },
              },
              {
                text: "Analyze this eye fundus image for signs of Diabetic Retinopathy. Provide the severity level (No DR, Mild, Moderate, Severe, Proliferative), a risk score (0-100), a list of specific findings (e.g., microaneurysms, hemorrhages, exudates), a medical recommendation, and your confidence level (0-1).",
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              severity: { type: Type.STRING, enum: ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'] },
              riskScore: { type: Type.NUMBER },
              findings: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendation: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
            },
            required: ["severity", "riskScore", "findings", "recommendation", "confidence"],
          },
        },
      });

      const result = JSON.parse(response.text || "{}");
      const newEntry: RetinopathyAnalysis = {
        ...result,
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        image: retinoImage
      };
      setRetinoAnalysis(newEntry);
      setRetinoHistory(prev => [newEntry, ...prev]);
    } catch (err) {
      console.error(err);
      setRetinoError("Failed to analyze fundus image. Please ensure it's a clear eye scan.");
    } finally {
      setRetinoLoading(false);
    }
  };

  const generateDailyPlan = async () => {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "Generate a personalized daily meal plan for a diabetic patient. Include Breakfast, Lunch, Dinner, and 2 Snacks. All foods must be low-GI. Provide nutritional breakdown for each meal.",
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                name: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                fats: { type: Type.NUMBER },
                giScore: { type: Type.NUMBER },
                description: { type: Type.STRING }
              },
              required: ["type", "name", "calories", "carbs", "protein", "fats", "giScore", "description"]
            }
          }
        }
      });

      const meals = JSON.parse(response.text || "[]").map((m: any) => ({ ...m, id: Math.random().toString(36).substr(2, 9) }));
      const totalCalories = meals.reduce((sum: number, m: any) => sum + m.calories, 0);
      const totalCarbs = meals.reduce((sum: number, m: any) => sum + m.carbs, 0);

      setCurrentPlan({
        id: Math.random().toString(36).substr(2, 9),
        date: new Date().toLocaleDateString(),
        meals,
        totalCalories,
        totalCarbs
      });
    } catch (err) {
      console.error(err);
      setPlanError("Failed to generate meal plan. Please try again.");
    } finally {
      setPlanLoading(false);
    }
  };

  const swapMeal = async (mealId: string, mealType: string) => {
    setSwapLoading(mealId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Suggest a low-GI alternative for a diabetic ${mealType}. Provide nutritional breakdown.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              fats: { type: Type.NUMBER },
              giScore: { type: Type.NUMBER },
              description: { type: Type.STRING }
            },
            required: ["name", "calories", "carbs", "protein", "fats", "giScore", "description"]
          }
        }
      });

      const newMeal = { ...JSON.parse(response.text || "{}"), id: Math.random().toString(36).substr(2, 9), type: mealType };
      
      setCurrentPlan(prev => {
        if (!prev) return null;
        const updatedMeals = prev.meals.map(m => m.id === mealId ? newMeal : m);
        return {
          ...prev,
          meals: updatedMeals,
          totalCalories: updatedMeals.reduce((sum, m) => sum + m.calories, 0),
          totalCarbs: updatedMeals.reduce((sum, m) => sum + m.carbs, 0)
        };
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSwapLoading(null);
    }
  };

  const savePlan = () => {
    if (currentPlan) {
      setSavedPlans(prev => [currentPlan, ...prev]);
      setCurrentPlan(null);
    }
  };

  const calculateProfile = (profile: typeof profileForm): UserProfile => {
    const heightInMeters = profile.height / 100;
    const bmi = profile.weight / (heightInMeters * heightInMeters);
    
    let bmr = (10 * profile.weight) + (6.25 * profile.height) - (5 * profile.age);
    if (profile.gender === 'male') bmr += 5;
    else bmr -= 161;
    
    const activityFactors = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      very: 1.725,
      extra: 1.9
    };
    
    const dailyCalorieNeeds = bmr * activityFactors[profile.activityLevel];
    
    return {
      ...profile,
      bmi: Number(bmi.toFixed(1)),
      dailyCalorieNeeds: Math.round(dailyCalorieNeeds)
    };
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedProfile = calculateProfile(profileForm);
    setUserProfile(updatedProfile);
    setIsProfileModalOpen(false);
  };

  const addReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const newReminder: Reminder = {
      id: Math.random().toString(36).substr(2, 9),
      time: formData.get('time') as string,
      label: formData.get('label') as string,
      type: formData.get('type') as any,
      enabled: true
    };
    setReminders(prev => [...prev, newReminder]);
    setIsReminderModalOpen(false);
  };

  const toggleReminder = (id: string) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  const removeReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
  };

  const totalStats = history.reduce((acc, curr) => ({
    calories: acc.calories + curr.calories,
    carbs: acc.carbs + curr.carbs,
    protein: acc.protein + curr.protein,
    fats: acc.fats + curr.fats
  }), { calories: 0, carbs: 0, protein: 0, fats: 0 });

  const macroData = [
    { name: 'Carbs', value: totalStats.carbs, color: '#007BFF' },
    { name: 'Protein', value: totalStats.protein, color: '#28A745' },
    { name: 'Fats', value: totalStats.fats, color: '#64748b' },
  ];

  return (
    <div className="min-h-screen bg-white selection:bg-primary-blue selection:text-white">
      {/* Profile Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-blue rounded-xl flex items-center justify-center text-white">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">User Profile</h2>
                    <p className="text-xs text-slate-500">Personalize your health experience</p>
                  </div>
                </div>
                <button onClick={() => setIsProfileModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleProfileSubmit} className="p-8 overflow-y-auto space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Age</label>
                    <input 
                      type="number" 
                      value={profileForm.age} 
                      onChange={e => setProfileForm({...profileForm, age: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gender</label>
                    <select 
                      value={profileForm.gender} 
                      onChange={e => setProfileForm({...profileForm, gender: e.target.value as any})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Scale className="w-3 h-3" /> Weight (kg)
                    </label>
                    <input 
                      type="number" 
                      value={profileForm.weight} 
                      onChange={e => setProfileForm({...profileForm, weight: parseFloat(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Ruler className="w-3 h-3" /> Height (cm)
                    </label>
                    <input 
                      type="number" 
                      value={profileForm.height} 
                      onChange={e => setProfileForm({...profileForm, height: parseFloat(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Activity Level</label>
                    <select 
                      value={profileForm.activityLevel} 
                      onChange={e => setProfileForm({...profileForm, activityLevel: e.target.value as any})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                    >
                      <option value="sedentary">Sedentary (Office job, little exercise)</option>
                      <option value="light">Lightly Active (Light exercise 1-3 days/week)</option>
                      <option value="moderate">Moderately Active (Moderate exercise 3-5 days/week)</option>
                      <option value="very">Very Active (Hard exercise 6-7 days/week)</option>
                      <option value="extra">Extra Active (Very hard exercise & physical job)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Diabetes Type</label>
                    <select 
                      value={profileForm.diabetesType} 
                      onChange={e => setProfileForm({...profileForm, diabetesType: e.target.value as any})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all"
                    >
                      <option value="Type 1">Type 1</option>
                      <option value="Type 2">Type 2</option>
                      <option value="Pre-diabetic">Pre-diabetic</option>
                      <option value="Gestational">Gestational</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Allergies</label>
                  <textarea 
                    value={profileForm.allergies} 
                    onChange={e => setProfileForm({...profileForm, allergies: e.target.value})}
                    placeholder="e.g. Peanuts, Shellfish, Gluten..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all h-24 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dietary Preferences</label>
                  <textarea 
                    value={profileForm.preferences} 
                    onChange={e => setProfileForm({...profileForm, preferences: e.target.value})}
                    placeholder="e.g. Vegetarian, Low-carb, No dairy..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-blue focus:border-transparent outline-none transition-all h-24 resize-none"
                  />
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full py-4 bg-primary-blue hover:bg-blue-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary-blue/20 transition-all"
                  >
                    Save Profile & Calculate Needs
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reminder Modal */}
      <AnimatePresence>
        {isReminderModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-green rounded-xl flex items-center justify-center text-white">
                    <Bell className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Add Reminder</h2>
                </div>
                <button onClick={() => setIsReminderModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={addReminder} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Time</label>
                  <input 
                    name="time"
                    type="time" 
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-green focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Label</label>
                  <input 
                    name="label"
                    type="text" 
                    placeholder="e.g. Morning Glucose Check"
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-green focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type</label>
                  <select 
                    name="type"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-green focus:border-transparent outline-none transition-all"
                  >
                    <option value="meal">Meal Time</option>
                    <option value="glucose">Glucose Check</option>
                    <option value="medication">Medication</option>
                  </select>
                </div>
                <button 
                  type="submit"
                  className="w-full py-4 bg-primary-green hover:bg-green-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary-green/20 transition-all"
                >
                  Set Reminder
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Navigation */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-blue rounded-lg flex items-center justify-center text-white">
              <Activity className="w-5 h-5" />
            </div>
            <span className="font-bold text-slate-900 hidden sm:inline">AI-Diet Planner</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <button onClick={() => document.getElementById('intro')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Intro</button>
            <button onClick={() => document.getElementById('objectives')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Objectives</button>
            <button onClick={() => setIsProfileModalOpen(true)} className="flex items-center gap-2 hover:text-primary-blue transition-colors">
              <UserCircle className="w-5 h-5" />
              <span>Profile</span>
            </button>
            <button onClick={() => setIsReminderModalOpen(true)} className="flex items-center gap-2 hover:text-primary-green transition-colors">
              <Bell className="w-5 h-5" />
              <span>Reminders</span>
            </button>
            <button onClick={() => document.getElementById('diet-plan')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Diet Plan</button>
            <button onClick={() => document.getElementById('meal-planner')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Meal Planner</button>
            <button onClick={() => document.getElementById('detection')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">AI Detection</button>
            <button onClick={() => document.getElementById('retinopathy')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Retinopathy</button>
            <button onClick={() => document.getElementById('methodology')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Methodology</button>
            <button onClick={() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary-blue transition-colors">Results</button>
          </div>
          <button 
            onClick={() => document.getElementById('intro')?.scrollIntoView({ behavior: 'smooth' })}
            className="bg-primary-blue text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-blue-600 transition-colors"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=2070" 
            alt="Healthy Food" 
            className="w-full h-full object-cover opacity-20"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-transparent to-white"></div>
        </div>

        <div className="container mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 mb-6 tracking-tight leading-tight">
              AI-Diet Planner for <br />
              <span className="text-primary-blue">Diabetic Patients</span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-600 mb-12 max-w-3xl mx-auto font-light">
              Personalized Nutrition Management Using Artificial Intelligence
            </p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => userProfile ? document.getElementById('intro')?.scrollIntoView({ behavior: 'smooth' }) : setIsProfileModalOpen(true)}
              className="bg-primary-blue text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg hover:shadow-primary-blue/30 transition-all flex items-center gap-2 mx-auto"
            >
              {userProfile ? "Explore Project" : "Complete Your Profile"} <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* User Profile Summary Section */}
      {userProfile && (
        <section id="profile" className="py-12 bg-white border-b border-slate-100">
          <div className="container mx-auto px-6">
            <div className="max-w-4xl mx-auto flex flex-col gap-8">
              <div className="bg-slate-50 rounded-[2.5rem] p-8 md:p-12 flex flex-col md:flex-row items-center gap-12">
                <div className="relative">
                  <div className="w-32 h-32 bg-primary-blue rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-xl shadow-primary-blue/20">
                    {userProfile.gender === 'male' ? 'M' : userProfile.gender === 'female' ? 'F' : 'O'}
                  </div>
                  <button 
                    onClick={() => setIsProfileModalOpen(true)}
                    className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-slate-600 hover:text-primary-blue transition-colors border border-slate-100"
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-8 text-center md:text-left">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">BMI Index</p>
                    <p className="text-3xl font-bold text-slate-900">{userProfile.bmi}</p>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      userProfile.bmi < 18.5 ? 'bg-blue-100 text-blue-600' :
                      userProfile.bmi < 25 ? 'bg-green-100 text-green-600' :
                      userProfile.bmi < 30 ? 'bg-yellow-100 text-yellow-600' :
                      'bg-red-100 text-red-600'
                    }`}>
                      {userProfile.bmi < 18.5 ? 'Underweight' :
                       userProfile.bmi < 25 ? 'Normal' :
                       userProfile.bmi < 30 ? 'Overweight' : 'Obese'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Daily Needs</p>
                    <p className="text-3xl font-bold text-slate-900">{userProfile.dailyCalorieNeeds}</p>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Calories / Day</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Diabetes</p>
                    <p className="text-xl font-bold text-slate-900">{userProfile.diabetesType}</p>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Condition</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Activity</p>
                    <p className="text-xl font-bold text-slate-900 capitalize">{userProfile.activityLevel}</p>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Lifestyle</span>
                  </div>
                </div>
              </div>

              {/* Reminders Quick View */}
              <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-green/10 rounded-xl flex items-center justify-center text-primary-green">
                      <BellRing className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">Health Reminders</h3>
                      <p className="text-xs text-slate-500">Stay on track with your routine</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {notificationPermission !== 'granted' && (
                      <button 
                        onClick={requestPermission}
                        className="text-xs font-bold text-primary-blue hover:underline flex items-center gap-1"
                      >
                        <Volume2 className="w-3 h-3" /> Enable Notifications
                      </button>
                    )}
                    <button 
                      onClick={() => setIsReminderModalOpen(true)}
                      className="bg-primary-green text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-green-600 transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Add New
                    </button>
                  </div>
                </div>

                {reminders.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                    <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">No reminders set yet</p>
                    <p className="text-xs text-slate-400 mt-1">Add reminders for meals or glucose checks</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {reminders.map(reminder => (
                      <div key={reminder.id} className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
                        reminder.enabled ? 'bg-white border-slate-100 shadow-sm' : 'bg-slate-50 border-transparent opacity-60'
                      }`}>
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            reminder.type === 'glucose' ? 'bg-red-50 text-red-500' : 
                            reminder.type === 'meal' ? 'bg-blue-50 text-blue-500' : 'bg-purple-50 text-purple-500'
                          }`}>
                            {reminder.type === 'glucose' ? <Activity className="w-5 h-5" /> : 
                             reminder.type === 'meal' ? <Utensils className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{reminder.time}</p>
                            <p className="text-xs text-slate-500 truncate max-w-[120px]">{reminder.label}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => toggleReminder(reminder.id)}
                            className={`w-10 h-6 rounded-full relative transition-colors ${reminder.enabled ? 'bg-primary-green' : 'bg-slate-300'}`}
                          >
                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${reminder.enabled ? 'right-1' : 'left-1'}`} />
                          </button>
                          <button 
                            onClick={() => removeReminder(reminder.id)}
                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Introduction */}
      <section id="intro" className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-1 bg-primary-blue rounded-full"></div>
                <h2 className="text-3xl font-bold text-slate-900">Introduction</h2>
              </div>
              <p className="text-lg text-slate-700 leading-relaxed">
                Diabetes mellitus is a chronic metabolic disorder affecting millions globally. Proper management is essential to prevent long-term complications. While diet planning plays a vital role, designing an appropriate plan is complex, depending on age, weight, activity, and preferences.
              </p>
              <p className="text-lg text-slate-700 leading-relaxed">
                Traditional diet planning often relies on general guidelines and manual calculations, which can be time-consuming and lack personalization. Our AI-based health solution uses advanced machine learning to monitor health patterns, predict risks, and provide tailored recommendations, making healthcare more accessible and efficient.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                <div className="p-8 bg-white rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-xl font-bold mb-4 text-primary-blue">Problem Definition</h3>
                  <p className="text-slate-600">Most diet plans are generalized and fail to address personal differences like metabolism and lifestyle, leading to poor adherence and inconsistent progress.</p>
                </div>
                <div className="p-8 bg-white rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="text-xl font-bold mb-4 text-primary-green">Project Scope</h3>
                  <p className="text-slate-600">Covers individualized nutrition strategies, examining personal factors, and leveraging AI-based tools for sustainable dietary support.</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Objectives & Impact */}
      <section id="objectives" className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-4xl font-bold mb-8 text-slate-900">Objectives & <span className="text-primary-blue">Expected Impact</span></h2>
              <div className="space-y-6">
                {objectives.map((obj, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="mt-1 p-1 bg-blue-50 rounded-full">
                      <CheckCircle className="w-5 h-5 text-primary-blue" />
                    </div>
                    <p className="text-lg text-slate-700">{obj}</p>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="p-10 bg-slate-900 text-white rounded-3xl shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Target className="w-32 h-32" />
              </div>
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <TrendingUp className="text-primary-green" /> Expected Outcomes
              </h3>
              <ul className="space-y-6">
                <li className="flex gap-4">
                  <div className="w-1.5 h-1.5 bg-primary-green rounded-full mt-2.5 shrink-0"></div>
                  <p className="text-slate-300"><strong className="text-white">Improved Wellness:</strong> Personalized plans that align with glucose levels and weight.</p>
                </li>
                <li className="flex gap-4">
                  <div className="w-1.5 h-1.5 bg-primary-green rounded-full mt-2.5 shrink-0"></div>
                  <p className="text-slate-300"><strong className="text-white">Better Compliance:</strong> Structured daily meal plans making it easier to follow diets consistently.</p>
                </li>
                <li className="flex gap-4">
                  <div className="w-1.5 h-1.5 bg-primary-green rounded-full mt-2.5 shrink-0"></div>
                  <p className="text-slate-300"><strong className="text-white">Clinical Support:</strong> Data-driven reports helping doctors understand patient progress clearly.</p>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Diet Plan Section */}
      <section id="diet-plan" className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Diet Plan <span className="text-primary-green">Design</span></h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Optimized daily intake requirements for diabetic patients (1,500–2,000 calories/day).</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                <Activity className="text-primary-blue" /> Daily Calorie & Carb Distribution
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="carbs" name="Carbs (g)" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div className="p-4 bg-blue-50 rounded-xl">
                  <p className="text-slate-500 mb-1">Total Calories</p>
                  <p className="text-xl font-bold text-primary-blue">1,800 kcal</p>
                </div>
                <div className="p-4 bg-green-50 rounded-xl">
                  <p className="text-slate-500 mb-1">Total Carbs</p>
                  <p className="text-xl font-bold text-primary-green">175g</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { title: "Whole Grains", img: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400" },
                { title: "Non-Starchy Veg", img: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=400" },
                { title: "Lean Protein", icon: <Utensils />, img: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&q=80&w=400" },
                { title: "Low-GI Fruits", img: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=400" }
              ].map((item, i) => (
                <div key={i} className="group relative rounded-2xl overflow-hidden aspect-square">
                  <img 
                    src={item.img} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-4">
                    <span className="text-white font-bold">{item.title}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* AI Meal Planner Section */}
      <section id="meal-planner" className="py-24 bg-slate-900 text-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">AI Personalized <span className="text-primary-green">Meal Planner</span></h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Generate a complete daily nutrition plan optimized for blood sugar stability. Swap meals you don't like and track your progress.</p>
            
            {!currentPlan && (
              <button
                onClick={generateDailyPlan}
                disabled={planLoading}
                className="mt-8 px-8 py-4 bg-primary-blue hover:bg-blue-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary-blue/20 transition-all flex items-center gap-2 mx-auto"
              >
                {planLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                {planLoading ? "Generating Your Plan..." : "Generate Daily Meal Plan"}
              </button>
            )}
          </div>

          <div className="max-w-6xl mx-auto">
            <AnimatePresence mode="wait">
              {currentPlan ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white/5 p-6 rounded-3xl border border-white/10">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary-blue/20 rounded-2xl flex items-center justify-center text-primary-blue">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">Plan for {currentPlan.date}</h3>
                        <p className="text-sm text-slate-400">Optimized for Low Glycemic Index</p>
                      </div>
                    </div>
                    <div className="flex gap-8">
                      <div className="text-center">
                        <p className="text-xs text-slate-500 uppercase font-bold mb-1">Total Calories</p>
                        <p className="text-2xl font-bold text-primary-green">{currentPlan.totalCalories}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500 uppercase font-bold mb-1">Total Carbs</p>
                        <p className="text-2xl font-bold text-primary-blue">{currentPlan.totalCarbs}g</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button 
                        onClick={generateDailyPlan}
                        className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-white"
                        title="Regenerate All"
                      >
                        <RefreshCw className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={savePlan}
                        className="px-6 py-3 bg-primary-green hover:bg-green-600 text-white rounded-xl font-bold transition-all flex items-center gap-2"
                      >
                        <Save className="w-5 h-5" /> Save Plan
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {currentPlan.meals.map((meal) => (
                      <motion.div
                        key={meal.id}
                        layout
                        className="bg-white rounded-3xl p-6 text-slate-900 flex flex-col h-full group"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className={`p-2 rounded-xl ${
                            meal.type === 'Breakfast' ? 'bg-orange-50 text-orange-500' :
                            meal.type === 'Lunch' ? 'bg-blue-50 text-blue-500' :
                            meal.type === 'Dinner' ? 'bg-indigo-50 text-indigo-500' :
                            'bg-green-50 text-green-500'
                          }`}>
                            {meal.type === 'Breakfast' ? <Coffee className="w-5 h-5" /> :
                             meal.type === 'Lunch' ? <Sun className="w-5 h-5" /> :
                             meal.type === 'Dinner' ? <Moon className="w-5 h-5" /> :
                             <Apple className="w-5 h-5" />}
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">{meal.type}</span>
                        </div>

                        <h4 className="text-lg font-bold mb-2 leading-tight">{meal.name}</h4>
                        <p className="text-xs text-slate-500 mb-4 flex-grow line-clamp-3">{meal.description}</p>

                        <div className="grid grid-cols-2 gap-2 mb-4">
                          <div className="bg-slate-50 p-2 rounded-lg text-center">
                            <p className="text-[8px] text-slate-400 uppercase">Calories</p>
                            <p className="text-sm font-bold">{meal.calories}</p>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-lg text-center">
                            <p className="text-[8px] text-slate-400 uppercase">GI Score</p>
                            <p className={`text-sm font-bold ${meal.giScore < 55 ? 'text-primary-green' : 'text-yellow-500'}`}>{meal.giScore}</p>
                          </div>
                        </div>

                        <button
                          onClick={() => swapMeal(meal.id, meal.type)}
                          disabled={swapLoading === meal.id}
                          className="w-full py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-primary-blue hover:text-primary-blue transition-all flex items-center justify-center gap-2"
                        >
                          {swapLoading === meal.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                          Swap Meal
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {savedPlans.length > 0 && (
              <div className="mt-16">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <History className="w-5 h-5 text-primary-blue" /> Saved Daily Plans
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedPlans.map((plan) => (
                    <div key={plan.id} className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:bg-white/10 transition-all group">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="text-xs text-slate-500 font-bold uppercase">{plan.date}</p>
                          <h4 className="text-lg font-bold">Daily Nutrition Log</h4>
                        </div>
                        <div className="p-2 bg-primary-green/20 text-primary-green rounded-lg">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="flex gap-4 mb-4">
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-500 uppercase mb-1">Calories</p>
                          <p className="text-lg font-bold">{plan.totalCalories}</p>
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-500 uppercase mb-1">Carbs</p>
                          <p className="text-lg font-bold text-primary-blue">{plan.totalCarbs}g</p>
                        </div>
                      </div>
                      <div className="flex -space-x-2">
                        {plan.meals.map((m, i) => (
                          <div key={i} className="w-8 h-8 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-[10px]" title={m.name}>
                            {m.type[0]}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      <section id="detection" className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Fully Functional <span className="text-primary-blue">AI Detection</span></h2>
            <p className="text-slate-600 max-w-2xl mx-auto">A complete nutrition tracking system: Use your camera to scan meals, track history, and monitor daily macro goals.</p>
          </div>

          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Scanner & Results */}
            <div className="lg:col-span-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Scanner Area */}
                <div className="space-y-6">
                  <div 
                    className={`relative aspect-square rounded-3xl border-2 border-dashed transition-all overflow-hidden ${image || showCamera ? 'border-primary-blue bg-blue-50/30' : 'border-slate-200 bg-slate-50'}`}
                  >
                    {showCamera ? (
                      <div className="relative w-full h-full">
                        <Webcam
                          audio={false}
                          ref={webcamRef}
                          screenshotFormat="image/jpeg"
                          className="w-full h-full object-cover"
                          videoConstraints={{ facingMode: "environment" }}
                          onUserMedia={() => setCameraError(null)}
                          onUserMediaError={(err) => {
                            console.error("Camera error:", err);
                            setCameraError("Could not access camera. Please check permissions.");
                          }}
                        />
                        {cameraError && (
                          <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center p-6 text-center">
                            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                            <p className="text-white font-medium mb-4">{cameraError}</p>
                            <button 
                              onClick={() => setShowCamera(false)}
                              className="px-6 py-2 bg-white text-slate-900 rounded-full font-bold"
                            >
                              Close
                            </button>
                          </div>
                        )}
                        <div className="absolute bottom-6 inset-x-0 flex justify-center gap-4">
                          <button 
                            onClick={capture}
                            className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl border-4 border-primary-blue text-primary-blue hover:scale-110 transition-transform"
                          >
                            <Camera className="w-8 h-8" />
                          </button>
                          <button 
                            onClick={() => setShowCamera(false)}
                            className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                          >
                            <X className="w-8 h-8" />
                          </button>
                        </div>
                      </div>
                    ) : image ? (
                      <div className="relative w-full h-full group">
                        <img src={image} alt="Uploaded food" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-4">
                          <button 
                            onClick={() => setShowCamera(true)}
                            className="bg-white text-slate-900 px-6 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-blue-50 transition-colors"
                          >
                            <Camera className="w-4 h-4" /> Retake
                          </button>
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="bg-white/20 backdrop-blur-md text-white px-6 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-white/30 transition-colors"
                          >
                            <Upload className="w-4 h-4" /> Upload New
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                        <div className="flex gap-4 mb-6">
                          <button 
                            onClick={() => setShowCamera(true)}
                            className="w-16 h-16 bg-primary-blue text-white rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                          >
                            <Camera className="w-8 h-8" />
                          </button>
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-16 h-16 bg-white text-primary-blue border border-slate-200 rounded-2xl flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                          >
                            <Upload className="w-8 h-8" />
                          </button>
                        </div>
                        <p className="font-bold text-slate-900">Scan Your Meal</p>
                        <p className="text-sm text-slate-500 mt-1">Use camera or upload a photo</p>
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleImageUpload} 
                          accept="image/*" 
                          className="hidden" 
                        />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={analyzeFood}
                    disabled={!image || loading}
                    className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all flex items-center justify-center gap-2 ${!image || loading ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-primary-blue text-white hover:bg-blue-600 shadow-primary-blue/20'}`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" /> Analyzing...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5" /> Analyze with AI
                      </>
                    )}
                  </button>

                  {error && (
                    <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}
                </div>

                {/* Analysis Results */}
                <div className="min-h-[400px]">
                  <AnimatePresence mode="wait">
                    {analysis ? (
                      <motion.div
                        key="results"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-slate-50 rounded-3xl p-6 border border-slate-100 h-full"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-xl font-bold text-slate-900">{analysis.foodName}</h3>
                            <span className={`inline-block px-2 py-0.5 mt-1 rounded text-[10px] font-bold uppercase tracking-wider ${analysis.suitability === 'High' ? 'bg-green-100 text-green-700' : analysis.suitability === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                              {analysis.suitability} Suitability
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-slate-500 uppercase font-bold">GI Score</p>
                            <p className={`text-xl font-bold ${analysis.glycemicIndex < 55 ? 'text-primary-green' : analysis.glycemicIndex < 70 ? 'text-yellow-500' : 'text-red-500'}`}>
                              {analysis.glycemicIndex}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mb-6">
                          <div className="bg-white p-3 rounded-xl shadow-sm">
                            <p className="text-[10px] text-slate-400 mb-1">Calories</p>
                            <p className="text-lg font-bold text-slate-900">{analysis.calories}</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl shadow-sm">
                            <p className="text-[10px] text-slate-400 mb-1">Carbs</p>
                            <p className="text-lg font-bold text-primary-blue">{analysis.carbs}g</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl shadow-sm">
                            <p className="text-[10px] text-slate-400 mb-1">Protein</p>
                            <p className="text-lg font-bold text-primary-green">{analysis.protein}g</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl shadow-sm">
                            <p className="text-[10px] text-slate-400 mb-1">Fats</p>
                            <p className="text-lg font-bold text-slate-600">{analysis.fats}g</p>
                          </div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                          <h4 className="text-[10px] font-bold text-primary-blue mb-1 flex items-center gap-1 uppercase">
                            <Lightbulb className="w-3 h-3" /> AI Recommendation
                          </h4>
                          <p className="text-slate-700 text-xs leading-relaxed italic">
                            "{analysis.recommendation}"
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 border-2 border-slate-100 rounded-3xl bg-slate-50/50">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                          <Activity className="w-8 h-8 text-slate-200" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-400">Awaiting Scan</h3>
                        <p className="text-xs text-slate-400 mt-2">Scan a meal to see nutritional breakdown</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Meal Inspiration Section */}
              <div className="mt-12">
                <MealInspiration />
              </div>

              {/* Meal History List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <History className="w-5 h-5 text-primary-blue" /> Recent Scans
                  </h3>
                  <span className="text-xs text-slate-400">{history.length} items logged</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <AnimatePresence initial={false}>
                    {history.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex gap-4 p-4 bg-white rounded-2xl border border-slate-200 group relative hover:shadow-lg hover:border-primary-blue/30 transition-all duration-300"
                      >
                        <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-100 shadow-sm">
                          <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start">
                              <h4 className="font-bold text-slate-900 truncate pr-6">{item.foodName}</h4>
                              <div className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
                                item.glycemicIndex < 55 ? 'bg-emerald-50 text-emerald-600' : 
                                item.glycemicIndex < 70 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                              }`}>
                                GI: {item.glycemicIndex}
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" /> {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          
                          <div className="grid grid-cols-4 gap-2 mt-2">
                            <div className="flex flex-col">
                              <span className="text-[8px] text-slate-400 uppercase font-bold">Kcal</span>
                              <span className="text-xs font-bold text-slate-700">{item.calories}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-slate-400 uppercase font-bold">Carbs</span>
                              <span className="text-xs font-bold text-primary-blue">{item.carbs}g</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-slate-400 uppercase font-bold">Prot</span>
                              <span className="text-xs font-bold text-primary-green">{item.protein}g</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-slate-400 uppercase font-bold">Fat</span>
                              <span className="text-xs font-bold text-amber-600">{item.fats}g</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteHistoryItem(item.id)}
                          className="absolute top-2 right-2 p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {history.length === 0 && (
                    <div className="md:col-span-2 py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
                      <p className="text-slate-400 text-sm">No meals logged yet today.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Daily Summary */}
            <div className="lg:col-span-4 space-y-6 sticky top-24">
              <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <TrendingUp className="w-24 h-24" />
                </div>
                
                <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                  Daily Progress
                </h3>

                <div className="space-y-8">
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <p className="text-sm text-slate-400">Calories Consumed</p>
                      <p className="text-2xl font-bold">{totalStats.calories} <span className="text-xs font-normal text-slate-500">/ 2000</span></p>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((totalStats.calories / 2000) * 100, 100)}%` }}
                        className="h-full bg-primary-green"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <p className="text-sm text-slate-400">Carb Intake</p>
                      <p className="text-2xl font-bold text-primary-blue">{totalStats.carbs}g <span className="text-xs font-normal text-slate-500">/ 225g</span></p>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((totalStats.carbs / 225) * 100, 100)}%` }}
                        className="h-full bg-primary-blue"
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/10">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">Macro Breakdown</h4>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={macroData}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {macroData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                            itemStyle={{ color: '#fff' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center gap-4 text-[10px] font-bold">
                      {macroData.map((m) => (
                        <div key={m.name} className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                          <span className="text-slate-400">{m.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-primary-blue shadow-sm">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-slate-900">Health Tip</h4>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {totalStats.carbs > 150 
                    ? "You're approaching your daily carb limit. Consider low-carb snacks like nuts or seeds for the rest of the day."
                    : "Great job maintaining your carb intake! Remember to stay hydrated and take a short walk after your next meal."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Diabetic Retinopathy Detection */}
      <section id="retinopathy" className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Diabetic <span className="text-primary-blue">Retinopathy Detection</span></h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Advanced AI screening for eye health. Upload fundus images to detect early signs of retinopathy and monitor risk levels.</p>
          </div>

          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Scanner & Results */}
            <div className="lg:col-span-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Upload Area */}
                <div className="space-y-6">
                  <div 
                    onClick={() => retinoInputRef.current?.click()}
                    className={`relative aspect-square rounded-3xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center overflow-hidden ${retinoImage ? 'border-primary-blue bg-blue-50/30' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <input 
                      type="file" 
                      ref={retinoInputRef} 
                      onChange={handleRetinoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    
                    {retinoImage ? (
                      <img src={retinoImage} alt="Fundus Scan" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-8">
                        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-primary-blue mx-auto mb-4">
                          <Eye className="w-8 h-8" />
                        </div>
                        <p className="font-bold text-slate-900">Upload Fundus Image</p>
                        <p className="text-sm text-slate-500 mt-1">Select a clear eye scan image</p>
                      </div>
                    )}

                    {retinoImage && (
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white font-bold flex items-center gap-2">
                          <Camera className="w-5 h-5" /> Change Image
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={analyzeRetinopathy}
                    disabled={!retinoImage || retinoLoading}
                    className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all flex items-center justify-center gap-2 ${!retinoImage || retinoLoading ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-primary-blue text-white hover:bg-blue-600 shadow-primary-blue/20'}`}
                  >
                    {retinoLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" /> Analyzing Scan...
                      </>
                    ) : (
                      <>
                        <Scan className="w-5 h-5" /> Start AI Screening
                      </>
                    )}
                  </button>

                  {retinoError && (
                    <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <p>{retinoError}</p>
                    </div>
                  )}
                </div>

                {/* Analysis Results */}
                <div className="min-h-[400px]">
                  <AnimatePresence mode="wait">
                    {retinoAnalysis ? (
                      <motion.div
                        key="retino-results"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-white rounded-3xl p-6 border border-slate-100 h-full shadow-sm"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-xl font-bold text-slate-900">Risk Assessment</h3>
                            <span className={`inline-block px-2 py-0.5 mt-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                              retinoAnalysis.severity === 'No DR' ? 'bg-green-100 text-green-700' : 
                              retinoAnalysis.severity === 'Mild' ? 'bg-blue-100 text-blue-700' :
                              retinoAnalysis.severity === 'Moderate' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {retinoAnalysis.severity}
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-slate-500 uppercase font-bold">Risk Score</p>
                            <p className={`text-xl font-bold ${retinoAnalysis.riskScore < 20 ? 'text-primary-green' : retinoAnalysis.riskScore < 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                              {retinoAnalysis.riskScore}%
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4 mb-6">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Clinical Findings</h4>
                          <div className="flex flex-wrap gap-2">
                            {retinoAnalysis.findings.map((finding, idx) => (
                              <span key={idx} className="px-3 py-1 bg-slate-50 rounded-full text-xs text-slate-600 border border-slate-100">
                                {finding}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                          <h4 className="text-[10px] font-bold text-primary-blue mb-1 flex items-center gap-1 uppercase">
                            <Stethoscope className="w-3 h-3" /> Medical Advice
                          </h4>
                          <p className="text-slate-700 text-xs leading-relaxed italic">
                            "{retinoAnalysis.recommendation}"
                          </p>
                        </div>

                        <div className="mt-6 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="flex items-center gap-1"><Info className="w-3 h-3" /> Confidence: {(retinoAnalysis.confidence * 100).toFixed(1)}%</span>
                          <span>ID: {retinoAnalysis.id}</span>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 border-2 border-slate-100 rounded-3xl bg-white/50">
                        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center shadow-sm mb-4">
                          <Scan className="w-8 h-8 text-slate-200" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-400">Awaiting Scan</h3>
                        <p className="text-xs text-slate-400 mt-2">Upload a fundus image for AI screening</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Retino History List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <History className="w-5 h-5 text-primary-blue" /> Screening History
                  </h3>
                  <span className="text-xs text-slate-400">{retinoHistory.length} scans recorded</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <AnimatePresence initial={false}>
                    {retinoHistory.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex gap-4 p-4 bg-white rounded-2xl border border-slate-100 group relative shadow-sm"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                          <img src={item.image} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm truncate">{item.severity}</h4>
                          <p className="text-[10px] text-slate-500">{new Date(item.timestamp).toLocaleDateString()} at {new Date(item.timestamp).toLocaleTimeString()}</p>
                          <div className="flex gap-3 mt-1">
                            <span className="text-[10px] font-bold text-primary-blue">Risk: {item.riskScore}%</span>
                            <span className="text-[10px] font-bold text-slate-400">{item.findings.length} Findings</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteRetinoItem(item.id)}
                          className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {retinoHistory.length === 0 && (
                    <div className="md:col-span-2 py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white">
                      <p className="text-slate-400 text-sm">No eye scans recorded yet.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Advanced Insights */}
            <div className="lg:col-span-4 space-y-6 sticky top-24">
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <FileText className="text-primary-blue w-5 h-5" /> Clinical Summary
                </h3>
                
                <div className="space-y-6">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-xs text-slate-400 mb-1 uppercase font-bold tracking-wider">Latest Severity</p>
                    <p className="text-xl font-bold text-slate-900">{retinoAnalysis?.severity || 'No Data'}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-slate-500">
                      <span>Screening Frequency</span>
                      <span>{retinoHistory.length > 0 ? 'Regular' : 'Not Started'}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-blue w-1/3" />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Risk Trend</h4>
                    {retinoHistory.length > 1 ? (
                      <div className="h-32 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={retinoHistory.slice().reverse()}>
                            <Bar dataKey="riskScore" fill="#007BFF" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="h-32 flex items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        <p className="text-[10px] text-slate-400 text-center px-4 italic">Need at least 2 scans to visualize risk trends.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-green-50 rounded-3xl border border-green-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-primary-green shadow-sm">
                    <Heart className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-slate-900">Prevention Tip</h4>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Regular eye exams are crucial for diabetic patients. Maintaining stable blood sugar and blood pressure levels significantly reduces the risk of vision loss.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Design Thinking Timeline */}
      <section id="methodology" className="py-24 bg-white overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Design Thinking <span className="text-primary-blue">Methodology</span></h2>
            <p className="text-slate-600">A human-centered approach to problem-solving.</p>
          </div>

          <div className="relative">
            <div className="hidden md:block timeline-line"></div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
              {designThinkingStages.map((item, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="relative flex flex-col items-center text-center"
                >
                  <div className="mb-6 timeline-dot"></div>
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 h-full">
                    <span className="block text-primary-blue font-bold mb-2">Stage {i + 1}</span>
                    <h3 className="text-xl font-bold mb-3">{item.stage}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results & Discussion */}
      <section id="results" className="py-24 bg-slate-900 text-white">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row gap-16 items-center">
            <div className="lg:w-1/2">
              <h2 className="text-4xl font-bold mb-8">Implementation <span className="text-primary-green">Screens</span></h2>
              <div className="space-y-4">
                {[
                  "Login / Registration Screen",
                  "User Profile (Medical History)",
                  "Blood Glucose Input Screen",
                  "AI Diet Recommendation Screen",
                  "Nutrition Breakdown & GI Scores",
                  "Progress Tracking Graphs"
                ].map((screen, i) => (
                  <div key={i} className="flex items-center gap-3 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-colors cursor-default group">
                    <Smartphone className="w-5 h-5 text-primary-green group-hover:scale-110 transition-transform" />
                    <span>{screen}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-1/2 relative">
              <div className="w-full max-w-sm mx-auto bg-slate-800 rounded-[3rem] p-4 border-8 border-slate-700 shadow-2xl aspect-[9/19] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-6 bg-slate-700 flex justify-center items-center">
                  <div className="w-16 h-1 bg-slate-600 rounded-full"></div>
                </div>
                <div className="mt-8 h-full bg-white rounded-[2rem] p-6 text-slate-900 overflow-hidden">
                  <div className="flex justify-between items-center mb-6">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary-blue" />
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400">Welcome back,</p>
                      <p className="text-xs font-bold">User</p>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl mb-4">
                    <p className="text-[10px] text-slate-500 mb-1">Current Glucose</p>
                    <p className="text-2xl font-bold text-primary-green">110 <span className="text-xs font-normal text-slate-400">mg/dL</span></p>
                  </div>
                  <p className="text-xs font-bold mb-3">Recommended Lunch</p>
                  <div className="space-y-3">
                    <div className="flex gap-3 items-center p-2 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-xs">🥗</div>
                      <div>
                        <p className="text-[10px] font-bold">Quinoa Salad</p>
                        <p className="text-[8px] text-slate-500">Low GI • 320 kcal</p>
                      </div>
                    </div>
                    <div className="flex gap-3 items-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-xs">🍗</div>
                      <div>
                        <p className="text-[10px] font-bold">Grilled Chicken</p>
                        <p className="text-[8px] text-slate-500">Lean Protein • 210 kcal</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 p-4 bg-primary-blue text-white rounded-2xl text-center">
                    <p className="text-[10px] font-bold">Track Meal</p>
                  </div>
                </div>
              </div>
              {/* Decorative elements */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary-blue/20 blur-3xl rounded-full"></div>
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-primary-green/20 blur-3xl rounded-full"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Future Enhancements */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Conclusion & <span className="text-primary-blue">Future Work</span></h2>
            <p className="text-slate-600 max-w-2xl mx-auto">The AI Diet Planner successfully demonstrates how AI can improve diabetes management through personalized planning.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {futureEnhancements.map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-primary-blue/30 transition-all"
              >
                <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary-blue mb-4">
                  {item.icon}
                </div>
                <h3 className="font-bold mb-2 text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 pt-24 pb-12 border-t border-slate-200">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-16 mb-16">
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-slate-900">AI-Diet <span className="text-primary-blue">Planner</span></h3>
              <p className="text-slate-600">Empowering diabetic patients through intelligent, data-driven nutritional guidance.</p>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm hover:text-primary-blue transition-colors">
                  <Github className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm hover:text-primary-blue transition-colors">
                  <Mail className="w-5 h-5" />
                </a>
              </div>
            </div>
            <div className="lg:col-span-2">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6">References</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
                <p>• American Diabetes Association (2023). Standards of Medical Care.</p>
                <p>• International Diabetes Federation (2021). IDF Diabetes Atlas.</p>
                <p>• Willett, W. C. et al. (2019). Diet and Type 2 Diabetes Risk.</p>
                <p>• Xu, B. et al. (2020). AI-Based Dietary Recommendation Systems.</p>
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
            <p>© AI-Diet Planner Project.</p>
            <div className="flex gap-8">
              <a href="#" className="hover:text-primary-blue">Privacy Policy</a>
              <a href="#" className="hover:text-primary-blue">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
      <HealthAssistant />
      <VoiceAssistant />
    </div>
  );
}
