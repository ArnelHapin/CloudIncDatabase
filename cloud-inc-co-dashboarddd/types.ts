import React from 'react';

export interface Appointment {
  Appt_ID: number;
  Patient_ID: number;
  Provider_ID: number | null;
  Appt_DateTime: string | null;
  Appt_type: string | null;
  Status: string | null;
  Room: string | null;
  Check_in_Time: string | null;
  Chief_complaint: string | null;
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  APPOINTMENTS = 'APPOINTMENTS',
  CLUSTERING = 'CLUSTERING',
  CLASSIFICATION = 'CLASSIFICATION',
}

export interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  color: string;
}