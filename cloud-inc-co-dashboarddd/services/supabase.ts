import { createClient } from '@supabase/supabase-js';
import { Appointment } from '../types';

// Safely retrieve environment variables to prevent runtime crashes if import.meta.env is undefined
const getEnvVar = (key: string, fallback: string): string => {
  try {
    const env = (import.meta as any).env;
    if (env && env[key]) {
      return env[key];
    }
  } catch (e) {
    // Ignore errors during env access
  }
  return fallback;
};

// On Vercel, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the project settings.
// We fallback to the hardcoded keys for local preview/development if env vars aren't set.
const SUPABASE_URL = getEnvVar('VITE_SUPABASE_URL', 'https://iqtlnczxffxxakrwqzmk.supabase.co');
const SUPABASE_ANON_KEY = getEnvVar('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlxdGxuY3p4ZmZ4eGFrcndxem1rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgxNjU5NDUsImV4cCI6MjA3Mzc0MTk0NX0.ZHpa2O2C1kWIrdIhYu0eWqpgjrPfSLhgod4oJeecXGA');

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const fetchAppointments = async (): Promise<Appointment[]> => {
  let allAppointments: Appointment[] = [];
  let from = 0;
  const chunkSize = 1000; // Supabase usually caps at 1000 rows per request
  const maxRecords = 20000; // Hard cap as requested
  let hasMore = true;

  console.log("Starting batched fetch...");

  try {
    while (hasMore && allAppointments.length < maxRecords) {
      const to = from + chunkSize - 1;
      
      const { data, error } = await supabase
        .from('Appointments')
        .select('*')
        .order('Appt_ID', { ascending: false })
        .range(from, to);

      if (error) {
        console.error('Error fetching appointments chunk:', error);
        throw new Error(`Database Error: ${error.message} (Code: ${error.code})`);
      }

      if (data && data.length > 0) {
        // Cast and add to our list
        allAppointments = [...allAppointments, ...(data as Appointment[])];
        
        console.log(`Fetched rows ${from} to ${from + data.length - 1}. Total so far: ${allAppointments.length}`);

        // If we got fewer records than we asked for, we've reached the end
        if (data.length < chunkSize) {
          hasMore = false;
        } else {
          // Prepare for next chunk
          from += chunkSize;
        }
      } else {
        hasMore = false;
      }
    }

    return allAppointments;
  } catch (err: any) {
    console.error("Fatal error during batch fetch:", err);
    throw err;
  }
};

// Subscribe to real-time changes on the Appointments table
export const subscribeToAppointments = (onUpdate: () => void) => {
  const subscription = supabase
    .channel('appointments-realtime')
    .on(
      'postgres_changes',
      {
        event: '*', // Listen to INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'Appointments',
      },
      (payload) => {
        console.log('Real-time update received:', payload);
        onUpdate();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(subscription);
  };
};