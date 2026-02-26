import { Injectable } from '@angular/core';
import { SimulationService } from './simulation.service';
import { TrackedEntity } from '../models/tracker.model';
import { BehaviorSubject } from 'rxjs';

const CRIMINAL_SPEED_THRESHOLD = 45; // km/h
const SUSPICION_REQUIRED = 5;        // points needed to identify

@Injectable({ providedIn: 'root' })
export class LogicDetectionService {
    public identifiedCriminal$ = new BehaviorSubject<TrackedEntity | null>(null);

    constructor(private sim: SimulationService) {
        this.sim.entities$.subscribe(entities => this.analyze(entities));
    }

    private analyze(entities: TrackedEntity[]): void {
        const suspects = entities.filter(e => e.type === 'suspect');
        const police = entities.find(e => e.type === 'police')!;
        const avgSpeed = suspects.reduce((s, e) => s + e.speed, 0) / suspects.length;

        suspects.forEach(suspect => {
            let score = suspect.suspicionScore;

            // Rule 1: Speed significantly above average
            if (suspect.speed > avgSpeed * 1.4) score += 2;

            // Rule 2: Moving away from police (distance growing)
            if (police) {
                const dist = this.distKm(suspect.position, police.position);
                if (dist > 0.5) score += 1;
            }

            // Rule 3: High speed absolute threshold
            if (suspect.speed >= CRIMINAL_SPEED_THRESHOLD) score += 2;

            suspect.suspicionScore = score;

            // Updated threshold since base scores are up to 85 now
            if (suspect.suspicionScore >= 100 && !suspect.identified) {
                suspect.identified = true;
                suspect.activityLogs.push({
                    timestamp: new Date(),
                    message: `⚠️ ALERT: ${suspect.name} flagged as criminal based on behavior analysis!`,
                    type: 'INVESTIGATION',
                    officer: 'Detection System'
                });
                this.identifiedCriminal$.next(suspect);
            }
        });
    }

    private distKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
        const R = 6371;
        const dLat = ((b.lat - a.lat) * Math.PI) / 180;
        const dLng = ((b.lng - a.lng) * Math.PI) / 180;
        const x =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    }
}
