import {
    Component, OnInit, OnDestroy, AfterViewInit, NgZone, HostListener, Input, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import { Subscription } from 'rxjs';
import { SimulationService } from '../../services/simulation.service';
import { LogicDetectionService } from '../../services/logic-detection.service';
import { TrackedEntity } from '../../models/tracker.model';

// fix leaflet default icon paths when bundled
const iconRetinaUrl = 'assets/marker-icon-2x.png';
const iconUrl = 'assets/marker-icon.png';
const shadowUrl = 'assets/marker-shadow.png';
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

@Component({
    selector: 'app-map',
    templateUrl: './map.component.html',
    styleUrls: ['./map.component.scss'],
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy {
    mapId = 'map-' + Math.random().toString(36).substring(2, 9);
    private map!: L.Map;
    private markers = new Map<string, L.Marker>();
    private polylines = new Map<string, L.Polyline>();
    private sub!: Subscription;
    private criminalSub!: Subscription;
    private resizeObserver?: ResizeObserver;
    constructor(
        public sim: SimulationService,
        private detection: LogicDetectionService,
        private zone: NgZone,
        private el: ElementRef
    ) { }

    @Input() isFullScreen = false;
    @Input() targetSuspectId?: string;

    ngOnInit(): void { }

    ngAfterViewInit(): void {
        this.zone.runOutsideAngular(() => {
            // Give the DOM a moment to render the unique ID
            setTimeout(() => {
                this.map = L.map(this.mapId, {
                    zoomControl: this.isFullScreen,
                    scrollWheelZoom: this.isFullScreen,
                    dragging: this.isFullScreen,
                    doubleClickZoom: this.isFullScreen,
                    touchZoom: this.isFullScreen,
                    keyboard: this.isFullScreen
                }).setView([19.0760, 72.8777], 13);

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(this.map);

                if (this.isFullScreen) {
                    this.map.setZoom(14);
                }

                this.sub = this.sim.entities$.subscribe(entities => this.updateMap(entities));
                this.criminalSub = this.detection.identifiedCriminal$.subscribe(criminal => {
                    if (criminal) this.flashCriminal(criminal.id);
                });

                // Automatically invalidate map size whenever its flexbox container resizes.
                // This guarantees the map paints correctly even if DOM layout relies on CSS grid/flex expansion.
                this.resizeObserver = new ResizeObserver(() => {
                    requestAnimationFrame(() => {
                        if (this.map) this.map.invalidateSize();
                    });
                });
                this.resizeObserver.observe(this.el.nativeElement);
            }, 0);
        });
    }

    private updateMap(entities: TrackedEntity[]): void {
        entities.forEach(entity => {
            const isTarget = !this.targetSuspectId || entity.id === this.targetSuspectId;
            const shouldShow = isTarget || entity.type === 'police';

            if (!shouldShow) {
                if (this.markers.has(entity.id)) {
                    this.markers.get(entity.id)!.removeFrom(this.map);
                    this.markers.delete(entity.id);
                }
                if (this.polylines.has(entity.id)) {
                    this.polylines.get(entity.id)!.removeFrom(this.map);
                    this.polylines.delete(entity.id);
                }
                return;
            }

            const { lat, lng } = entity.position;

            // Create or update marker
            if (!this.markers.has(entity.id)) {
                const icon = this.buildIcon(entity);
                const marker = L.marker([lat, lng], { icon })
                    .addTo(this.map)
                    .bindTooltip(entity.name, { permanent: false, direction: 'top' });
                this.markers.set(entity.id, marker);
            } else {
                const marker = this.markers.get(entity.id)!;
                marker.setLatLng([lat, lng]);
                if (entity.identified && entity.type === 'suspect') {
                    marker.setIcon(this.buildCriminalIcon());
                    marker.openTooltip();
                }
            }

            // Draw / update polyline
            if (entity.hidePath) {
                if (this.polylines.has(entity.id)) {
                    this.polylines.get(entity.id)!.removeFrom(this.map);
                    this.polylines.delete(entity.id);
                }
            } else {
                const latlngs = entity.path.map(p => [p.lat, p.lng] as [number, number]);
                if (!this.polylines.has(entity.id)) {
                    const color = this.pathColor(entity);
                    const poly = L.polyline(latlngs, { color, weight: 2, opacity: 0.7 }).addTo(this.map);
                    this.polylines.set(entity.id, poly);
                } else {
                    this.polylines.get(entity.id)!.setLatLngs(latlngs);
                }
            }
        });
    }

    private flashCriminal(id: string): void {
        const marker = this.markers.get(id);
        if (marker) {
            marker.setIcon(this.buildCriminalIcon());
            marker.openPopup();
        }
    }

    private buildIcon(entity: TrackedEntity): L.DivIcon {
        const bg = this.pathColor(entity);
        return L.divIcon({
            className: '',
            html: `<div class="dot-marker" style="background:${bg}"></div>`,
            iconSize: [12, 12],
            iconAnchor: [6, 6],
        });
    }

    private buildCriminalIcon(): L.DivIcon {
        return L.divIcon({
            className: '',
            html: `<div class="dot-marker criminal-dot"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
        });
    }

    private pathColor(entity: TrackedEntity): string {
        if (entity.type === 'police') return '#475569'; // Gray for police
        if (entity.identified || entity.isCriminal) return '#e11d48'; // Crime Scene / Identified (Red)
        return '#3b82f6'; // Match the simplified "Suspects" legend color (Blue)
    }

    @HostListener('window:resize')
    onResize() {
        if (this.map) {
            this.map.invalidateSize();
        }
    }

    ngOnDestroy(): void {
        this.sub?.unsubscribe();
        this.criminalSub?.unsubscribe();
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
        if (this.map) {
            this.map.remove();
        }
    }
}
