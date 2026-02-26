import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import {
  TrackedEntity,
  LatLng,
  ActivityLog,
  Note,
  Communication,
  Evidence,
} from '../models/tracker.model';

const BASE_LAT = 19.076; // Mumbai center
const BASE_LNG = 72.8777;
const TICK_MS = 1500;

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function moveLatLng(
  pos: LatLng,
  speedKmh: number,
  directionDeg: number,
): LatLng {
  const distKm = (speedKmh * TICK_MS) / 3600000;
  const rad = (directionDeg * Math.PI) / 180;
  const dLat = (distKm / 111) * Math.cos(rad);
  const dLng =
    (distKm / (111 * Math.cos((pos.lat * Math.PI) / 180))) * Math.sin(rad);
  return { lat: pos.lat + dLat, lng: pos.lng + dLng };
}

@Injectable({ providedIn: 'root' })
export class SimulationService {
  private entities: TrackedEntity[] = [];
  private subscription: Subscription | null = null;

  public entities$ = new BehaviorSubject<TrackedEntity[]>([]);
  public running$ = new BehaviorSubject<boolean>(false);

  /** Index of the criminal among suspects (0–4) */
  private criminalIndex: number = Math.floor(Math.random() * 5);

  constructor() {
    this.initEntities();
  }

  private initEntities(): void {
    // Police officer
    const police: TrackedEntity = {
      id: 'police-1',
      name: 'Inspector Verma',
      type: 'police',
      isCriminal: false,
      position: { lat: BASE_LAT, lng: BASE_LNG },
      path: [{ lat: BASE_LAT, lng: BASE_LNG }],
      speed: randomBetween(25, 35),
      direction: randomBetween(0, 360),
      activityLogs: [
        {
          timestamp: new Date(),
          message: 'Inspector Verma deployed to patrol zone.',
          type: 'SURVEILLANCE',
          officer: 'System',
        },
      ],
      identified: false,
      suspicionScore: 0,
    };

    const suspectsData = [
      {
        name: 'Vikram Sharma',
        age: 34,
        title: 'Investment Banker',
        risk: 'High Risk',
        status: 'UNDER SURVEILLANCE',
        addr: 'Bandra West, Mumbai',
      },
      {
        name: 'Anjali Desai',
        age: 28,
        title: 'Artist',
        risk: 'Medium',
        status: 'PERSON OF INTEREST',
        addr: 'Juhu, Mumbai',
      },
      {
        name: 'Rahul Patel',
        age: 45,
        title: 'Real Estate Developer',
        risk: 'Low Risk',
        status: 'CLEARED',
        addr: 'Malabar Hill, Mumbai',
      },
      {
        name: 'Priya Kapoor',
        age: 31,
        title: 'Journalist',
        risk: 'High Risk',
        status: 'PERSON OF INTEREST',
        addr: 'Nariman Point, Mumbai',
      },
      {
        name: 'Amit Singh',
        age: 52,
        title: 'Retired Detective',
        risk: 'Medium',
        status: 'COOPERATING',
        addr: 'Andheri East, Mumbai',
      },
    ];

    const suspects: TrackedEntity[] = suspectsData.map((data, i) => {
      let notes: Note[] = [];
      let communications: Communication[] = [];
      let evidence: Evidence[] = [];
      let activityLogs: ActivityLog[] = [];
      let timelineEvents: ActivityLog[] = [];

      const alibiMap: Record<string, string> = {
        'Vikram Sharma':
          '"Claims to have been at a business dinner during the time of murder"',
        'Anjali Desai':
          '"Claims to have been working on paintings in her studio all evening"',
        'Rahul Patel': '"Attending a charity gala at the Taj Mahal Palace"',
        'Priya Kapoor': '"Claims to have been investigating a story in Colaba"',
        'Amit Singh': '"At home"',
      };
      const alibiStatement = alibiMap[data.name] || '"No alibi provided"';

      if (data.name === 'Vikram Sharma') {
        notes = [
          {
            type: 'BACKGROUND',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-22T00:00:00'),
            content:
              'Anjali Desai has history of disputes with victim. Financial records show she was in debt. Possible motive established.',
          },
          {
            type: 'SURVEILLANCE',
            priority: 'MEDIUM',
            author: 'Officer Patil',
            timestamp: new Date('2026-02-21T21:30:00'),
            content:
              'Security footage from nearby buildings being reviewed. Multiple cameras captured movements around the timeframe.',
          },
          {
            type: 'EVIDENCE',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T19:50:00'),
            content:
              'Paint samples found at scene sent to forensics. Initial analysis suggests artistic-grade materials. Awaiting detailed report.',
          },
          {
            type: 'INTERVIEW',
            priority: 'LOW',
            author: 'Officer Rao',
            timestamp: new Date('2026-02-21T17:15:00'),
            content:
              'Vikram Sharma interview completed. Claims he was at business dinner. Provided contact details for witnesses. Demeanor was nervous but cooperative.',
          },
          {
            type: 'OBSERVATION',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T15:00:00'),
            content:
              'Initial crime scene assessment completed. Evidence suggests premeditated attack. Multiple points of entry examined.',
          },
        ];
        communications = [
          {
            id: 'C001-S002',
            linkedSuspects: ['Vikram Sharma'],
            type: 'Phone Call',
            durationMinutes: 14,
            parties: ['Vikram Sharma', 'Unknown Caller'],
            priority: 'LOW',
            timestamp: new Date('2026-02-21T18:30:00'),
            summary:
              'Brief conversation. Cell tower bounce near industrial park.',
          },
          {
            id: 'C002-S002',
            linkedSuspects: ['Vikram Sharma'],
            type: 'In Person',
            durationMinutes: 45,
            parties: ['Vikram Sharma', 'Marcus Thorne (Assoc)'],
            priority: 'LOW',
            timestamp: new Date('2026-02-20T14:00:00'),
            summary: 'Meeting at warehouse district.',
          },
          {
            id: 'C003-S002',
            linkedSuspects: ['Vikram Sharma'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Vikram Sharma', 'Shipment Company'],
            priority: 'MEDIUM',
            timestamp: new Date('2026-02-19T09:15:00'),
            summary: 'Inquiry regarding delayed cargo shipment.',
          },
          {
            id: 'C004-S002',
            linkedSuspects: ['Vikram Sharma'],
            type: 'Text Message',
            durationMinutes: undefined,
            parties: ['Anonymous', 'Vikram Sharma'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-21T21:05:00'),
            summary: 'Single text received: "The package is secure."',
          },
          {
            id: 'C005-S002',
            linkedSuspects: ['Vikram Sharma'],
            type: 'Phone Call',
            durationMinutes: 2,
            parties: ['Vikram Sharma', 'Burner Phone'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-22T02:30:00'),
            summary: 'Encrypted call. Could not trace origin.',
          },
        ];
        evidence = [
          {
            id: 'E001',
            title: 'Paint Samples',
            status: 'ANALYZING',
            priority: 'CRITICAL',
            description:
              "Multiple paint samples found on victim's clothing. Artistic-grade materials.",
            location: 'Crime Scene - Juhu Apartment',
            collectedBy: 'Forensic Team Alpha',
            timestamp: new Date('2026-02-21T14:15:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E002',
            title: 'Security Footage',
            status: 'REVIEWED',
            priority: 'HIGH',
            description:
              'Footage shows individual matching suspect description near scene at 8:15 PM.',
            location: 'Juhu - Corner Store',
            collectedBy: 'Inspector Verma',
            timestamp: new Date('2026-02-21T15:00:00'),
            linkedSuspects: [],
          },
          {
            id: 'E003',
            title: 'Fingerprints',
            status: 'PROCESSED',
            priority: 'HIGH',
            description:
              'Partial fingerprints lifted from door handle. Running through database.',
            location: 'Crime Scene - Entry Door',
            collectedBy: 'Forensic Team Alpha',
            timestamp: new Date('2026-02-21T14:00:00'),
            linkedSuspects: [],
          },
          {
            id: 'E004',
            title: 'Phone Records',
            status: 'OBTAINED',
            priority: 'MEDIUM',
            description:
              'Phone records for all suspects during critical timeframe. Multiple gaps noted.',
            location: 'Telecom Provider',
            collectedBy: 'Officer Rao',
            timestamp: new Date('2026-02-21T17:30:00'),
            linkedSuspects: [],
          },
          {
            id: 'E005',
            title: 'Clothing Fiber',
            status: 'ANALYZING',
            priority: 'MEDIUM',
            description:
              "Unusual fabric fiber found. Does not match victim's clothing or apartment textiles.",
            location: 'Crime Scene - Living Room',
            collectedBy: 'Forensic Team Beta',
            timestamp: new Date('2026-02-21T15:45:00'),
            linkedSuspects: [],
          },
          {
            id: 'E006',
            title: 'Financial Records',
            status: 'REVIEWED',
            priority: 'HIGH',
            description:
              'Documents showing financial disputes with multiple individuals. Vikram Sharma transaction flagged.',
            location: "Victim's Home Office",
            collectedBy: 'Inspector Verma',
            timestamp: new Date('2026-02-21T17:00:00'),
            linkedSuspects: ['Vikram Sharma'],
          },
        ];
        activityLogs = [
          {
            type: 'SURVEILLANCE',
            timestamp: new Date('2026-02-22T00:30:00'),
            officer: 'Officer Joshi',
            message:
              "Movement tracking update. All suspects' locations verified and logged. No suspicious activity noted.",
          },
          {
            type: 'WARRANT',
            timestamp: new Date('2026-02-21T23:00:00'),
            officer: 'Inspector Verma',
            message:
              "Search warrant application submitted. Warrant requested for suspect S002's studio. Awaiting judicial approval.",
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T21:30:00'),
            officer: 'Inspector Verma',
            message:
              'Case status briefing conducted. Evidence review meeting held. Focus narrowed to suspects S001, S002, S004.',
          },
          {
            type: 'INTERVIEW',
            timestamp: new Date('2026-02-21T20:15:00'),
            officer: 'Officer Rao',
            message:
              'Suspect S003 - Rahul Patel interviewed. Provided solid alibi with multiple witnesses. Status updated to cleared.',
          },
          {
            type: 'EVIDENCE',
            timestamp: new Date('2026-02-21T18:50:00'),
            officer: 'Inspector Verma',
            message:
              'Paint samples sent to forensics lab. Priority analysis requested. Results expected within 48 hours.',
          },
          {
            type: 'SURVEILLANCE',
            timestamp: new Date('2026-02-21T16:30:00'),
            officer: 'Officer Joshi',
            message:
              'Surveillance initiated on high-priority suspects. Teams deployed to monitor suspects S001 and S002.',
          },
          {
            type: 'INTERVIEW',
            timestamp: new Date('2026-02-21T16:00:00'),
            officer: 'Officer Rao',
            message:
              'Suspect S001 - Vikram Sharma interviewed. Initial statement taken. Business dinner alibi provided.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T15:15:00'),
            officer: 'Inspector Verma',
            message:
              "Suspect list compiled. Five persons of interest identified based on victim's recent contacts.",
          },
          {
            type: 'FORENSICS',
            timestamp: new Date('2026-02-21T14:00:00'),
            officer: 'Forensic Team Alpha',
            message:
              'Crime scene investigation initiated. Evidence collection began. Multiple samples collected for analysis.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T13:45:00'),
            officer: 'Inspector Verma',
            message:
              'Lead detective assigned to case. Case ID CASE-2026-001 created. Investigation officially opened.',
          },
          {
            type: 'RESPONSE',
            timestamp: new Date('2026-02-21T13:30:00'),
            officer: 'Officer Patil',
            message:
              'First responder arrived on scene. Victim discovered deceased. Scene secured, CSI team requested.',
          },
          {
            type: 'DISPATCH',
            timestamp: new Date('2026-02-21T13:15:00'),
            officer: 'Dispatch Central',
            message:
              '911 call received - Reported incident at Bandra West apartment building. Anonymous caller reported suspicious activity and unresponsive individual.',
          },
        ];
        timelineEvents = [
          {
            timestamp: new Date('2026-02-21T22:00:00'),
            officer: 'Amit Singh',
            type: 'SURVEILLANCE',
            message: 'Shopping trip',
            location: 'Phoenix Palladium Mall',
          },
          {
            timestamp: new Date('2026-02-21T22:30:00'),
            officer: 'Priya Kapoor',
            type: 'SURVEILLANCE',
            message: 'Interview session',
            location: 'Lower Parel - News Station',
          },
          {
            timestamp: new Date('2026-02-21T23:15:00'),
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: 'Left gallery opening',
            location: 'Kala Ghoda Art Gallery',
          },
          {
            timestamp: new Date('2026-02-21T23:30:00'),
            officer: 'Vikram Sharma',
            type: 'SURVEILLANCE',
            message: 'Left office building',
            location: 'Marine Drive',
          },
          {
            timestamp: new Date('2026-02-21T23:30:00'),
            officer: 'Amit Singh',
            type: 'SURVEILLANCE',
            message: 'Returned home',
            location: 'Andheri East Apartment',
          },
          {
            timestamp: new Date('2026-02-22T00:00:00'),
            officer: 'Rahul Patel',
            type: 'SURVEILLANCE',
            message: 'Charity gala arrival',
            location: 'Taj Mahal Palace',
          },
          {
            timestamp: new Date('2026-02-22T01:00:00'),
            officer: 'Vikram Sharma',
            type: 'SURVEILLANCE',
            message: 'Dinner meeting',
            location: 'Colaba Restaurant',
          },
          {
            timestamp: new Date('2026-02-22T01:15:00'),
            priority: 'CRITICAL',
            officer: 'Priya Kapoor',
            type: 'SURVEILLANCE',
            message: 'Following investigative lead',
            location: 'Powai',
          },
          {
            timestamp: new Date('2026-02-22T01:45:00'),
            priority: 'CRITICAL',
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: "Spotted near victim's apartment",
            location: 'Juhu - Near Crime Scene',
          },
          {
            timestamp: new Date('2026-02-22T02:30:00'),
            priority: 'CRITICAL',
            officer: 'Amit Singh',
            type: 'SURVEILLANCE',
            message: 'Still at residence',
            location: 'Andheri East Apartment',
          },
          {
            timestamp: new Date('2026-02-22T03:30:00'),
            officer: 'Vikram Sharma',
            type: 'SURVEILLANCE',
            message: 'Current location',
            location: 'Bandra West, Mumbai',
          },
          {
            timestamp: new Date('2026-02-22T04:00:00'),
            officer: 'Priya Kapoor',
            type: 'SURVEILLANCE',
            message: 'Current location',
            location: 'Nariman Point, Mumbai',
          },
          {
            timestamp: new Date('2026-02-22T04:15:00'),
            officer: 'Rahul Patel',
            type: 'SURVEILLANCE',
            message: 'Still at gala event',
            location: 'Taj Mahal Palace',
          },
          {
            timestamp: new Date('2026-02-22T05:00:00'),
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: 'Returned to studio',
            location: 'Juhu Studio',
          },
        ];
      } else if (data.name === 'Anjali Desai') {
        notes = [
          {
            type: 'EVIDENCE',
            priority: 'CRITICAL',
            author: 'Forensic Team Beta',
            timestamp: new Date('2026-02-22T01:30:00'),
            content:
              "Paint analysis complete. Chemical composition matches suspect's studio materials with 98% certainty. Sending for final verification.",
          },
          {
            type: 'SURVEILLANCE',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T23:00:00'),
            content:
              "Security camera from coffee shop shows suspect walking toward victim's apartment at 8:10 PM. Wearing dark clothing, different from gallery attire.",
          },
          {
            type: 'BACKGROUND',
            priority: 'HIGH',
            author: 'Officer Rao',
            timestamp: new Date('2026-02-21T21:15:00'),
            content:
              'Victim owed suspect ₹25,00,000 for commissioned artwork. Multiple payment delays over past 6 months. Suspect facing eviction.',
          },
          {
            type: 'EVIDENCE',
            priority: 'MEDIUM',
            author: 'Forensic Team Alpha',
            timestamp: new Date('2026-02-21T19:50:00'),
            content:
              "Paint samples from crime scene match artistic-grade materials. Forensics running comparison with suspect's studio supplies.",
          },
          {
            type: 'INTERVIEW',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T16:30:00'),
            content:
              'Suspect claims she was in her studio working on paintings all evening. No witnesses to corroborate. Appeared evasive when questioned.',
          },
        ];

        communications = [
          {
            id: 'C001-S001',
            linkedSuspects: ['Anjali Desai'],
            type: 'Phone Call',
            durationMinutes: 4,
            parties: ['Victim', 'Anjali Desai'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-21T19:45:00'),
            summary:
              'Heated argument recorded on voicemail. Suspect demanding immediate payment.',
          },
          {
            id: 'C002-S001',
            linkedSuspects: ['Anjali Desai'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Victim', 'Anjali Desai'],
            priority: 'CRITICAL',
            timestamp: new Date('2026-02-21T14:30:00'),
            summary:
              'Final notice from victim to suspect regarding eviction proceedings.',
          },
          {
            id: 'C003-S001',
            linkedSuspects: ['Anjali Desai'],
            type: 'In Person',
            durationMinutes: 30,
            parties: ['Victim', 'Anjali Desai'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-20T10:00:00'),
            summary:
              'Meeting at Kala Ghoda Art Gallery. Witnesses report voices were raised.',
          },
          {
            id: 'C004-S001',
            linkedSuspects: ['Anjali Desai'],
            type: 'Text Message',
            durationMinutes: undefined,
            parties: ['Victim', 'Anjali Desai'],
            priority: 'CRITICAL',
            timestamp: new Date('2026-02-21T22:15:00'),
            summary:
              'Text received: "If you don\'t pay the ₹6,00,000, there will be consequences."',
          },
        ];

        evidence = [
          {
            id: 'E001-S002',
            title: 'Paint Samples',
            status: 'ANALYZED',
            priority: 'CRITICAL',
            description:
              "Titanium white and cadmium red paint traces found on victim's clothing and door frame. Artistic-grade materials.",
            location: 'Crime Scene - Juhu Apartment',
            collectedBy: 'Forensic Team Alpha',
            timestamp: new Date('2026-02-21T14:15:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E002-S002',
            title: 'Security Camera Footage',
            status: 'REVIEWED',
            priority: 'CRITICAL',
            description:
              "Footage shows suspect at 8:10 PM walking toward victim's apartment building in dark clothing.",
            location: 'Juhu Coffee Shop',
            collectedBy: 'Inspector Verma',
            timestamp: new Date('2026-02-21T23:00:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E003-S002',
            title: 'Fabric Fibers',
            status: 'ANALYZING',
            priority: 'HIGH',
            description:
              "Dark wool fibers found at scene. Consistent with artist's clothing. Lab testing in progress.",
            location: 'Crime Scene - Living Room',
            collectedBy: 'Forensic Team Beta',
            timestamp: new Date('2026-02-21T15:45:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E004-S002',
            title: 'Payment Records',
            status: 'REVIEWED',
            priority: 'MEDIUM',
            description:
              'Commission contract for ₹25,00,000 artwork. Multiple payment delay notices from suspect.',
            location: "Victim's Home Office",
            collectedBy: 'Officer Rao',
            timestamp: new Date('2026-02-21T18:30:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E005-S002',
            title: 'Text Messages',
            status: 'RECOVERED',
            priority: 'CRITICAL',
            description:
              'Threatening text messages to victim. Final message sent at 7:45 PM on night of murder.',
            location: 'Phone Records',
            collectedBy: 'Tech Unit',
            timestamp: new Date('2026-02-21T21:30:00'),
            linkedSuspects: ['Anjali Desai'],
          },
          {
            id: 'E006-S002',
            title: 'Shoe Print',
            status: 'PROCESSING',
            priority: 'HIGH',
            description:
              "Partial shoe print in paint residue. Women's size 8. Pattern consistent with artist boots.",
            location: 'Crime Scene - Hallway',
            collectedBy: 'Forensic Team Alpha',
            timestamp: new Date('2026-02-21T15:00:00'),
            linkedSuspects: ['Anjali Desai'],
          },
        ];

        activityLogs = [
          {
            type: 'WARRANT',
            timestamp: new Date('2026-02-22T03:30:00'),
            officer: 'Inspector Verma',
            message:
              "Search warrant approved. Warrant issued for suspect's studio and residence. Execution scheduled.",
          },
          {
            type: 'FORENSICS',
            timestamp: new Date('2026-02-22T01:30:00'),
            officer: 'Forensic Team Beta',
            message:
              'Paint analysis complete. 98% match confirmed. Evidence now critical priority.',
          },
          {
            type: 'EVIDENCE',
            timestamp: new Date('2026-02-21T23:00:00'),
            officer: 'Inspector Verma',
            message:
              'Security footage obtained. Video shows suspect near crime scene at 8:10 PM - contradicts alibi.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T21:15:00'),
            officer: 'Officer Rao',
            message:
              'Financial motive established. ₹25,00,000 unpaid commission discovered. Suspect facing eviction.',
          },
          {
            type: 'FORENSICS',
            timestamp: new Date('2026-02-21T19:50:00'),
            officer: 'Forensic Team Alpha',
            message:
              "Paint sample analysis initiated. Paint from crime scene sent for comparison with suspect's materials.",
          },
          {
            type: 'FORENSICS',
            timestamp: new Date('2026-02-21T19:50:00'),
            officer: 'Forensic Team Alpha',
            message:
              "Paint sample analysis initiated. Paint from crime scene sent for comparison with suspect's materials.",
          },
          {
            type: 'INTERVIEW',
            timestamp: new Date('2026-02-21T16:30:00'),
            officer: 'Inspector Verma',
            message:
              "Initial interview at suspect's studio. Suspect claims studio alibi. No witnesses. Appeared nervous and evasive.",
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T15:00:00'),
            officer: 'Inspector Verma',
            message:
              "Suspect added to investigation. Anjali Desai identified through victim's financial records.",
          },
        ];

        timelineEvents = [
          {
            timestamp: new Date('2026-02-21T23:15:00'),
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: 'Left gallery opening',
            location: 'Kala Ghoda Art Gallery',
          },
          {
            timestamp: new Date('2026-02-22T01:45:00'),
            priority: 'CRITICAL',
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: "Spotted near victim's apartment",
            location: 'Juhu - Near Crime Scene',
          },
          {
            timestamp: new Date('2026-02-22T05:00:00'),
            officer: 'Anjali Desai',
            type: 'SURVEILLANCE',
            message: 'Returned to studio',
            location: 'Juhu Studio',
          },
        ];
      } else if (data.name === 'Rahul Patel') {
        notes = [
          {
            type: 'EVIDENCE',
            priority: 'MEDIUM',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T22:30:00'),
            content:
              'Photo evidence from gala shows suspect in multiple pictures throughout evening. Timestamps align with crime timeframe. Alibi solid.',
          },
          {
            type: 'OBSERVATION',
            priority: 'LOW',
            author: 'Officer Rao',
            timestamp: new Date('2026-02-21T21:30:00'),
            content:
              "Multiple witnesses confirm suspect's presence at gala entire evening.Over 50 guests and photographers can verify.",
          },
          {
            type: 'BACKGROUND',
            priority: 'LOW',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T19:30:00'),
            content:
              'Business relationship with victim. Joint property development project. Minor disputes over zoning issues but nothing serious.',
          },
          {
            type: 'INTERVIEW',
            priority: 'LOW',
            author: 'Officer Patil',
            timestamp: new Date('2026-02-21T17:00:00'),
            content:
              'Suspect fully cooperative. Provided detailed timeline of evening. Claims he was at Taj charity gala from 6:30 PM to midnight.',
          },
        ];

        communications = [
          {
            id: 'C001-S003',
            linkedSuspects: ['Rahul Patel'],
            type: 'In Person',
            durationMinutes: 120,
            parties: ['Victim', 'Project Team'],
            priority: 'LOW',
            timestamp: new Date('2026-02-18T14:30:00'),
            summary:
              'Project meeting at development site. All attendees reported professional atmosphere.',
          },
          {
            id: 'C002-S003',
            linkedSuspects: ['Rahul Patel'],
            type: 'Phone Call',
            durationMinutes: 6,
            parties: ['Victim', 'Rahul Patel'],
            priority: 'LOW',
            timestamp: new Date('2026-02-19T21:00:00'),
            summary:
              'Discussion about property timeline. Both parties in agreement. Call ended on positive note.',
          },
          {
            id: 'C003-S003',
            linkedSuspects: ['Rahul Patel'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Victim', 'Rahul Patel'],
            priority: 'LOW',
            timestamp: new Date('2026-02-20T15:30:00'),
            summary:
              'Professional email discussing zoning permits for joint property development. Cordial tone. Scheduled meeting for Feb 23.',
          },
        ];

        evidence = [
          {
            id: 'E001-S003',
            title: 'Gala Photography',
            status: 'REVIEWED',
            priority: 'LOW',
            description:
              'Professional event photos showing suspect at gala. Multiple timestamps from 6:45 PM to 11:30 PM.',
            location: 'Taj Mahal Palace Event',
            collectedBy: 'Officer Rao',
            timestamp: new Date('2026-02-21T21:30:00'),
            linkedSuspects: ['Rahul Patel'],
          },
          {
            id: 'E002-S003',
            title: 'Witness Statements',
            status: 'OBTAINED',
            priority: 'LOW',
            description:
              "Statements from 12 gala attendees confirming suspect's continuous presence.",
            location: 'Bandra Police Station',
            collectedBy: 'Officer Patil',
            timestamp: new Date('2026-02-21T20:30:00'),
            linkedSuspects: ['Rahul Patel'],
          },
          {
            id: 'E003-S003',
            title: 'Phone Location Data',
            status: 'ANALYZED',
            priority: 'LOW',
            description:
              'Cell tower data places phone at Taj Mahal Palace from 6:30 PM to 12:15 AM.',
            location: 'Telecom Provider',
            collectedBy: 'Tech Unit',
            timestamp: new Date('2026-02-21T23:00:00'),
            linkedSuspects: ['Rahul Patel'],
          },
        ];

        activityLogs = [
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T23:30:00'),
            officer: 'Inspector Verma',
            message:
              'Suspect status updated to CLEARED. Solid alibi verified. Removed from active investigation.',
          },
          {
            type: 'EVIDENCE',
            timestamp: new Date('2026-02-21T22:00:00'),
            officer: 'Inspector Verma',
            message:
              "Alibi confirmed. Photographic and witness evidence verify suspect's location.",
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T20:15:00'),
            officer: 'Inspector Verma',
            message:
              'Witness verification initiated. Contacting guests from Taj charity gala.',
          },
        ];

        timelineEvents = [
          {
            timestamp: new Date('2026-02-22T00:00:00'),
            officer: 'Rahul Patel',
            priority: 'LOW',
            type: 'SURVEILLANCE',
            message: 'Charity gala arrival',
            location: 'Taj Mahal Palace',
          },
          {
            timestamp: new Date('2026-02-22T04:15:00'),
            officer: 'Rahul Patel',
            priority: 'LOW',
            type: 'SURVEILLANCE',
            message: 'Still at gala event',
            location: 'Taj Mahal Palace',
          },
          {
            timestamp: new Date('2026-02-22T05:29:00'),
            officer: 'Rahul Patel',
            priority: 'LOW',
            type: 'SURVEILLANCE',
            message: 'Returned home',
            location: 'Malabar Hill Residence',
          },
        ];
      } else if (data.name === 'Priya Kapoor') {
        notes = [
          {
            type: 'SURVEILLANCE',
            priority: 'MEDIUM',
            author: 'Officer Rao',
            timestamp: new Date('2026-02-22T00:30:00'),
            content:
              "Suspect's editor confirms she was working on victim story but says she wasn't assigned Colaba lead that night.",
          },
          {
            type: 'EVIDENCE',
            priority: 'HIGH',
            author: 'Tech Unit',
            timestamp: new Date('2026-02-21T22:45:00'),
            content:
              'Phone records show 90-minute gap in activity during critical timeframe. Phone was either off or in airplane mode.',
          },
          {
            type: 'BACKGROUND',
            priority: 'HIGH',
            author: 'Officer Joshi',
            timestamp: new Date('2026-02-21T20:30:00'),
            content:
              "Victim was subject of investigative piece suspect was writing about corporate fraud. Story could have destroyed victim's reputation.",
          },
          {
            type: 'INTERVIEW',
            priority: 'HIGH',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T17:30:00'),
            content:
              'Suspect claims she was in Colaba researching exposé story. Cannot provide specific witnesses. Says sources are confidential.',
          },
        ];

        communications = [
          {
            id: 'C001-S004',
            linkedSuspects: ['Priya Kapoor'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Anonymous Source', 'Priya Kapoor'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-21T22:30:00'),
            summary:
              "Encrypted email from source providing documents about victim's alleged fraud.",
          },
          {
            id: 'C002-S004',
            linkedSuspects: ['Priya Kapoor'],
            type: 'Text Message',
            durationMinutes: undefined,
            parties: ['Editor', 'Priya Kapoor'],
            priority: 'MEDIUM',
            timestamp: new Date('2026-02-21T01:30:00'),
            summary:
              'Messages about victim story. Editor cautioned about legal risks. Suspect insisted on pursuing story.',
          },
          {
            id: 'C003-S004',
            linkedSuspects: ['Priya Kapoor'],
            type: 'Phone Call',
            durationMinutes: 4,
            parties: ['Victim', 'Priya Kapoor'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-21T21:30:00'),
            summary:
              'Tense conversation. Suspect sought comment for story. Victim refused and became hostile.',
          },
          {
            id: 'C004-S004',
            linkedSuspects: ['Priya Kapoor'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Victim', 'Priya Kapoor'],
            priority: 'HIGH',
            timestamp: new Date('2026-02-20T20:00:00'),
            summary:
              'Request for interview regarding corporate fraud investigation. Victim declined and threatened defamation lawsuit.',
          },
        ];

        evidence = [
          {
            id: 'E001-S004',
            title: 'Phone Records',
            status: 'ANALYZED',
            priority: 'CRITICAL',
            description:
              '90-minute gap in phone activity from 7:30 PM to 9:00 PM - covering time of murder.',
            location: 'Telecom Provider',
            collectedBy: 'Tech Unit',
            timestamp: new Date('2026-02-21T22:45:00'),
            linkedSuspects: ['Priya Kapoor'],
          },
          {
            id: 'E002-S004',
            title: 'Draft Article',
            status: 'RECOVERED',
            priority: 'HIGH',
            description:
              "Draft article exposing victim's corporate fraud. Includes unverified claims and confidential sources.",
            location: "Suspect's Laptop",
            collectedBy: 'Cyber Unit',
            timestamp: new Date('2026-02-22T01:15:00'),
            linkedSuspects: ['Priya Kapoor'],
          },
          {
            id: 'E003-S004',
            title: 'Encrypted Emails',
            status: 'ANALYZED',
            priority: 'HIGH',
            description:
              'Emails between suspect and anonymous source detailing fraudulent activities of the victim.',
            location: "Suspect's Email Account",
            collectedBy: 'Cyber Unit',
            timestamp: new Date('2026-02-21T23:30:00'),
            linkedSuspects: ['Priya Kapoor'],
          },
          {
            id: 'E004-S004',
            title: 'Witness Statement',
            status: 'OBTAINED',
            priority: 'MEDIUM',
            description:
              "Editor confirms suspect's persistence on the story despite legal warnings, but could not verify her whereabouts.",
            location: 'News Network HQ',
            collectedBy: 'Inspector Verma',
            timestamp: new Date('2026-02-22T10:00:00'),
            linkedSuspects: ['Priya Kapoor'],
          },
        ];

        activityLogs = [
          {
            type: 'SURVEILLANCE',
            timestamp: new Date('2026-02-22T02:00:00'),
            officer: 'Officer Patil',
            message:
              'Surveillance initiated. Suspect elevated to high priority. Monitoring activated.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-22T00:30:00'),
            officer: 'Officer Rao',
            message:
              'Alibi contradicted. Editor states no Colaba assignment. Alibi appears false.',
          },
          {
            type: 'EVIDENCE',
            timestamp: new Date('2026-02-21T22:45:00'),
            officer: 'Tech Unit',
            message:
              'Phone gap discovered. Critical 90-minute period with no phone activity during murder timeframe.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T21:00:00'),
            officer: 'Officer Joshi',
            message:
              'Motive established. Investigative story about victim discovered. Career implications significant.',
          },
          {
            type: 'INTERVIEW',
            timestamp: new Date('2026-02-21T17:30:00'),
            officer: 'Inspector Verma',
            message:
              'Initial interview conducted. Suspect claims Colaba alibi. Unable to provide verifiable witnesses.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T15:30:00'),
            officer: 'Inspector Verma',
            message:
              'Suspect identified. Priya Kapoor added based on recent hostile exchanges with victim.',
          },
        ];

        timelineEvents = [
          {
            timestamp: new Date('2026-02-21T22:30:00'),
            officer: 'Priya Kapoor',
            priority: 'MEDIUM',
            type: 'SURVEILLANCE',
            message: 'Interview session',
            location: 'Lower Parel - News Station',
          },
          {
            timestamp: new Date('2026-02-22T01:15:00'),
            priority: 'CRITICAL',
            officer: 'Priya Kapoor',
            type: 'SURVEILLANCE',
            message: 'Following investigative lead',
            location: 'Colaba',
          },
          {
            timestamp: new Date('2026-02-22T04:00:00'),
            officer: 'Priya Kapoor',
            priority: 'MEDIUM',
            type: 'SURVEILLANCE',
            message: 'Current location',
            location: 'Nariman Point, Mumbai',
          },
        ];
      } else if (data.name === 'Amit Singh') {
        notes = [
          {
            type: 'EVIDENCE',
            priority: 'MEDIUM',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-22T00:00:00'),
            content:
              'Building security shows suspect entering apartment at 6:15 PM. No evidence of leaving until next morning.',
          },
          {
            type: 'OBSERVATION',
            priority: 'LOW',
            author: 'Officer Rao',
            timestamp: new Date('2026-02-21T22:15:00'),
            content:
              'Former colleagues describe him as by-the-book officer. No disciplinary issues. Good relationship with victim during service years.',
          },
          {
            type: 'BACKGROUND',
            priority: 'HIGH',
            author: 'Officer Joshi',
            timestamp: new Date('2026-02-21T21:00:00'),
            content:
              'Retired detective with 25 years experience. Expert knowledge of crime scene procedures. Knows how to avoid leaving evidence.',
          },
          {
            type: 'INTERVIEW',
            priority: 'LOW',
            author: 'Inspector Verma',
            timestamp: new Date('2026-02-21T18:30:00'),
            content:
              'Former colleague interviewed. Claims he was home alone watching TV. Lives alone, no witnesses. Very cooperative, offering assistance with investigation.',
          },
        ];

        communications = [
          {
            id: 'C001-S005',
            linkedSuspects: ['Amit Singh'],
            type: 'Phone Call',
            durationMinutes: 15,
            parties: ['Inspector Verma', 'Amit Singh'],
            priority: 'LOW',
            timestamp: new Date('2026-02-21T18:30:00'),
            summary:
              'Suspect called to offer assistance with investigation. Provided insights on investigative procedures.',
          },
          {
            id: 'C002-S005',
            linkedSuspects: ['Amit Singh'],
            type: 'Email',
            durationMinutes: undefined,
            parties: ['Victim', 'Amit Singh'],
            priority: 'LOW',
            timestamp: new Date('2026-02-22T03:30:00'),
            summary:
              'Email about upcoming police retirement event. Coordinating attendance.',
          },
          {
            id: 'C003-S005',
            linkedSuspects: ['Amit Singh'],
            type: 'Phone Call',
            durationMinutes: 8,
            parties: ['Victim', 'Amit Singh'],
            priority: 'LOW',
            timestamp: new Date('2026-02-18T16:00:00'),
            summary:
              'Casual conversation between former colleagues. Discussed old cases. Friendly tone throughout.',
          },
        ];

        evidence = [
          {
            id: 'E001-S005',
            title: 'Building Security Video',
            status: 'REVIEWED',
            priority: 'MEDIUM',
            description:
              'Security footage shows suspect entering building at 6:15 PM. No exit recorded until 7:00 AM next day.',
            location: 'Andheri East Apartment Building',
            collectedBy: 'Officer Rao',
            timestamp: new Date('2026-02-22T00:00:00'),
            linkedSuspects: ['Amit Singh'],
          },
          {
            id: 'E002-S005',
            title: 'TV Streaming Records',
            status: 'ANALYZED',
            priority: 'LOW',
            description:
              'Account activity shows streaming from 6:30 PM to 11:00 PM. Programs played continuously.',
            location: 'Streaming Service',
            collectedBy: 'Tech Unit',
            timestamp: new Date('2026-02-22T00:30:00'),
            linkedSuspects: ['Amit Singh'],
          },
          {
            id: 'E003-S005',
            title: 'Service Record',
            status: 'REVIEWED',
            priority: 'LOW',
            description:
              '25-year service record. Commendations for detective work. No disciplinary issues.',
            location: 'Police Archives',
            collectedBy: 'Officer Joshi',
            timestamp: new Date('2026-02-21T22:30:00'),
            linkedSuspects: ['Amit Singh'],
          },
        ];

        activityLogs = [
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-22T01:30:00'),
            officer: 'Inspector Verma',
            message:
              'Status updated to COOPERATING. Suspect continues to assist investigation. Currently considered low-medium priority.',
          },
          {
            type: 'EVIDENCE',
            timestamp: new Date('2026-02-22T00:00:00'),
            officer: 'Officer Rao',
            message:
              'Security footage reviewed. Video shows entry at 6:15 PM, no exit until morning.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T21:30:00'),
            officer: 'Officer Joshi',
            message:
              'Background check completed. Clean service record. No red flags in personal or professional history.',
          },
          {
            type: 'INTERVIEW',
            timestamp: new Date('2026-02-21T18:30:00'),
            officer: 'Inspector Verma',
            message:
              'Interview conducted. Suspect extremely cooperative. Offered assistance. Provided home alone alibi.',
          },
          {
            type: 'INVESTIGATION',
            timestamp: new Date('2026-02-21T16:00:00'),
            officer: 'Inspector Verma',
            message:
              'Former colleague added to investigation. Amit Singh included due to recent contact with victim and investigative expertise',
          },
        ];

        timelineEvents = [
          {
            timestamp: new Date('2026-02-21T22:00:00'),
            officer: 'Amit Singh',
            priority: 'LOW',
            type: 'SURVEILLANCE',
            message: 'Shopping trip',
            location: 'Phoenix Palladium Mall',
          },
          {
            timestamp: new Date('2026-02-21T23:30:00'),
            officer: 'Amit Singh',
            priority: 'LOW',
            type: 'SURVEILLANCE',
            message: 'Returned home',
            location: 'Andheri East Apartment',
          },
          {
            timestamp: new Date('2026-02-22T02:30:00'),
            priority: 'CRITICAL',
            officer: 'Amit Singh',
            type: 'SURVEILLANCE',
            message: 'Still at residence',
            location: 'Andheri East Apartment',
          },
        ];
      }

      return {
        id: `S00${i + 1}`,
        name: data.name,
        age: data.age,
        profession: data.title,
        riskLevel: data.risk as any,
        status: data.status as any,
        address: data.addr,
        alibiStatement: alibiStatement,
        type: 'suspect',
        isCriminal: i === this.criminalIndex,

        notes,
        communications,
        evidence,

        position: {
          lat: BASE_LAT + randomBetween(-0.02, 0.02),
          lng: BASE_LNG + randomBetween(-0.02, 0.02),
        },
        path: [],
        // Criminal is 40-60% faster and changes direction often
        speed:
          i === this.criminalIndex
            ? randomBetween(55, 75)
            : randomBetween(10, 25),
        direction: randomBetween(0, 360),
        activityLogs: activityLogs,
        timelineEvents: timelineEvents,
        identified: false,
        suspicionScore:
          data.risk === 'High Risk' ? 85 : data.risk === 'Medium' ? 50 : 15,
      };
    });

    // ensure existing data has IDs initialized
    suspects.forEach((s) => {
      s.path.push({ ...s.position });
      s.notes?.forEach(
        (n: any) => (n.id = n.id || Math.random().toString(36).substring(2, 9)),
      );
      s.communications?.forEach(
        (c: any) => (c.id = c.id || Math.random().toString(36).substring(2, 9)),
      );
      s.evidence?.forEach(
        (e: any) => (e.id = e.id || Math.random().toString(36).substring(2, 9)),
      );
      s.activityLogs?.forEach(
        (a: any) => (a.id = a.id || Math.random().toString(36).substring(2, 9)),
      );
      s.timelineEvents?.forEach(
        (t: any) => (t.id = t.id || Math.random().toString(36).substring(2, 9)),
      );

      // Generate a 3-day historical path radiating backwards from their current start position
      const historicalPointsCount = 60; // Create 60 points to represent a long trail
      const history: LatLng[] = [];
      let currentPos = { ...s.position };
      let currentDir = randomBetween(0, 360);

      for (let j = 0; j < historicalPointsCount; j++) {
        // simulate backwards walking to drop historical crumbs
        currentDir = (currentDir + randomBetween(-30, 30)) % 360;
        // Move backward with a much higher speed to cover more ground over 3 days
        currentPos = moveLatLng(currentPos, s.speed * 4, currentDir);
        history.unshift({ ...currentPos }); // push to front so the trail ends at their start pos
      }

      if (s.isCriminal) {
        // create a suspicious missing window of tracking for the real criminal
        s.historicalPath = [history.slice(0, 20), history.slice(40)];
      } else {
        s.historicalPath = [history];
      }
    });

    this.entities = [police, ...suspects];
    this.entities$.next([...this.entities]);
  }

  start(): void {
    if (this.running$.value) return;
    this.running$.next(true);
    this.subscription = interval(TICK_MS).subscribe(() => this.tick());
  }

  stop(): void {
    this.subscription?.unsubscribe();
    this.running$.next(false);
  }

  reset(): void {
    this.stop();
    this.criminalIndex = Math.floor(Math.random() * 5);
    this.initEntities();
  }

  // --- CRUD OPERATIONS ---

  private generateId(): string {
    return Math.random().toString(36).substring(2, 9);
  }

  // Generic helper to update a suspect's array field
  private updateSuspectArray<T extends { id?: string }>(
    suspectId: string,
    arrayName:
      | 'notes'
      | 'communications'
      | 'evidence'
      | 'activityLogs'
      | 'timelineEvents',
    item: T,
    action: 'add' | 'update' | 'delete',
  ): void {
    const entity = this.entities.find((e) => e.id === suspectId);
    if (!entity || entity.type !== 'suspect') return;

    const array = entity[arrayName] as unknown as T[];
    if (!array) return;

    if (action === 'add') {
      if (!item.id) item.id = this.generateId();
      array.unshift(item); // Add to beginning
    } else if (action === 'update') {
      const index = array.findIndex((i) => i.id === item.id);
      if (index !== -1) array[index] = item;
    } else if (action === 'delete') {
      const index = array.findIndex((i) => i.id === item.id);
      if (index !== -1) array.splice(index, 1);
    }

    this.entities$.next([...this.entities]);
  }

  // Notes
  addNote(suspectId: string, note: Note) {
    this.updateSuspectArray(suspectId, 'notes', note, 'add');
  }
  updateNote(suspectId: string, note: Note) {
    this.updateSuspectArray(suspectId, 'notes', note, 'update');
  }
  deleteNote(suspectId: string, noteId: string) {
    this.updateSuspectArray(
      suspectId,
      'notes',
      { id: noteId } as any,
      'delete',
    );
  }

  // Communications
  addCommunication(suspectId: string, comm: Communication) {
    this.updateSuspectArray(suspectId, 'communications', comm, 'add');
  }
  updateCommunication(suspectId: string, comm: Communication) {
    this.updateSuspectArray(suspectId, 'communications', comm, 'update');
  }
  deleteCommunication(suspectId: string, commId: string) {
    this.updateSuspectArray(
      suspectId,
      'communications',
      { id: commId } as any,
      'delete',
    );
  }

  // Evidence
  addEvidence(suspectId: string, evidence: Evidence) {
    this.updateSuspectArray(suspectId, 'evidence', evidence, 'add');
  }
  updateEvidence(suspectId: string, evidence: Evidence) {
    this.updateSuspectArray(suspectId, 'evidence', evidence, 'update');
  }
  deleteEvidence(suspectId: string, evId: string) {
    this.updateSuspectArray(
      suspectId,
      'evidence',
      { id: evId } as any,
      'delete',
    );
  }

  // Activity Logs
  addActivityLog(suspectId: string, log: ActivityLog) {
    this.updateSuspectArray(suspectId, 'activityLogs', log, 'add');
  }
  updateActivityLog(suspectId: string, log: ActivityLog) {
    this.updateSuspectArray(suspectId, 'activityLogs', log, 'update');
  }
  deleteActivityLog(suspectId: string, logId: string) {
    this.updateSuspectArray(
      suspectId,
      'activityLogs',
      { id: logId } as any,
      'delete',
    );
  }

  // Timeline Events
  addTimelineEvent(suspectId: string, log: ActivityLog) {
    this.updateSuspectArray(suspectId, 'timelineEvents', log, 'add');
  }
  updateTimelineEvent(suspectId: string, log: ActivityLog) {
    this.updateSuspectArray(suspectId, 'timelineEvents', log, 'update');
  }
  deleteTimelineEvent(suspectId: string, logId: string) {
    this.updateSuspectArray(
      suspectId,
      'timelineEvents',
      { id: logId } as any,
      'delete',
    );
  }

  togglePath(id: string): void {
    const entity = this.entities.find((e) => e.id === id);
    if (entity) {
      entity.hidePath = !entity.hidePath;
      this.entities$.next([...this.entities]);
    }
  }

  private tick(): void {
    this.entities = this.entities.map((entity) => {
      // Slightly randomize direction each tick
      const dirDelta = randomBetween(-20, 20);
      // Criminal makes sharper turns
      const criminalDirDelta = entity.isCriminal
        ? randomBetween(-60, 60)
        : dirDelta;
      const newDir = (entity.direction + criminalDirDelta + 360) % 360;

      const newPos = moveLatLng(entity.position, entity.speed, newDir);
      const newPath = [...entity.path, newPos];
      if (newPath.length > 80) newPath.shift(); // keep last 80 points

      const logs = [...entity.activityLogs];
      const timelineDetails = [...(entity.timelineEvents || [])];

      // Add periodic log entries
      if (Math.random() < 0.15) {
        const newLog = this.generateLog(entity, newPos);
        logs.push(newLog);
        if (logs.length > 20) logs.shift();

        timelineDetails.push(newLog);
        if (timelineDetails.length > 20) timelineDetails.shift();
      }

      return {
        ...entity,
        position: newPos,
        path: newPath,
        direction: newDir,
        activityLogs: logs,
        timelineEvents: timelineDetails,
      };
    });
    this.entities$.next([...this.entities]);
  }

  private generateLog(entity: TrackedEntity, pos: LatLng): ActivityLog {
    const locations = [
      'Bandra West',
      'Andheri East',
      'Colaba',
      'Juhu Beach',
      'Marine Drive',
      'Worli Sea Face',
      'Dharavi',
      'Powai',
      'Malad West',
      'Borivali',
      'Goregaon',
      'Vile Parle',
      'Santacruz',
      'Khar',
      'Kurla',
      'Lower Parel',
      'Dadar',
      'Mahim',
      'Sion',
      'Chembur',
      'Ghatkopar',
      'Mulund',
    ];
    const randomLoc = locations[Math.floor(Math.random() * locations.length)];

    const messages = entity.isCriminal
      ? [
          `${entity.name} spotted moving erratically near ${randomLoc}.`,
          `${entity.name} increased speed abruptly near ${randomLoc}.`,
          `${entity.name} changed direction sharply near ${randomLoc}.`,
          `${entity.name} moving away from ${randomLoc} at high speed.`,
        ]
      : [
          `${entity.name} seen near ${randomLoc}.`,
          `${entity.name} appears calm and stationary at ${randomLoc}.`,
          `${entity.name} moving at normal pace through ${randomLoc}.`,
        ];
    return {
      id: this.generateId(),
      timestamp: new Date(),
      message: messages[Math.floor(Math.random() * messages.length)],
      type: 'SURVEILLANCE',
      officer: 'System',
      location: randomLoc,
    };
  }
}
