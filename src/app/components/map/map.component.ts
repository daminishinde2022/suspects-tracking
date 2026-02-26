import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  NgZone,
  HostListener,
  Input,
  ElementRef,
  ChangeDetectorRef,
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
  private historyPolylines = new Map<string, L.Polyline>();
  private sub!: Subscription;
  private criminalSub!: Subscription;
  private resizeObserver?: ResizeObserver;
  constructor(
    public sim: SimulationService,
    private detection: LogicDetectionService,
    private zone: NgZone,
    private el: ElementRef,
    private cdr: ChangeDetectorRef,
  ) {}

  @Input() isFullScreen = false;
  @Input() targetSuspectId?: string;

  legendSuspects: {
    name: string;
    colorHex: string;
  }[] = [];

  ngOnInit(): void {}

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
          keyboard: this.isFullScreen,
        }).setView([19.076, 72.8777], 13);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(this.map);

        // Add static Crime Scene marker
        const crimeSceneIcon = L.divIcon({
          className: '',
          html: `<div class="dot-marker criminal-dot"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([19.076, 72.8777], { icon: crimeSceneIcon })
          .addTo(this.map)
          .bindTooltip('Crime Scene', { permanent: false, direction: 'top' });

        if (this.isFullScreen) {
          this.map.setZoom(14);
        }

        this.sub = this.sim.entities$.subscribe((entities) => {
          this.updateLegend(entities);
          this.updateMap(entities);
        });
        this.criminalSub = this.detection.identifiedCriminal$.subscribe(
          (criminal) => {
            if (criminal) this.flashCriminal(criminal.id);
          },
        );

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

  private updateLegend(entities: TrackedEntity[]): void {
    const suspects = entities.filter(
      (e) =>
        e.type === 'suspect' &&
        (!this.targetSuspectId || e.id === this.targetSuspectId),
    );
    this.legendSuspects = suspects.map((s) => ({
      name: s.name,
      colorHex: this.pathColor(s),
    }));
    this.cdr.detectChanges();
  }

  private updateMap(entities: TrackedEntity[]): void {
    entities.forEach((entity) => {
      const isTarget =
        !this.targetSuspectId || entity.id === this.targetSuspectId;
      const shouldShow = isTarget && entity.type !== 'police';

      if (!shouldShow) {
        if (this.markers.has(entity.id)) {
          this.markers.get(entity.id)!.removeFrom(this.map);
          this.markers.delete(entity.id);
        }
        if (this.polylines.has(entity.id)) {
          this.polylines.get(entity.id)!.removeFrom(this.map);
          this.polylines.delete(entity.id);
        }
        if (this.historyPolylines.has(entity.id)) {
          this.historyPolylines.get(entity.id)!.removeFrom(this.map);
          this.historyPolylines.delete(entity.id);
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
          marker.openTooltip();
        }
      }

      // Draw / update polyline
      if (entity.hidePath) {
        if (this.polylines.has(entity.id)) {
          this.polylines.get(entity.id)!.removeFrom(this.map);
          this.polylines.delete(entity.id);
        }
        if (this.historyPolylines.has(entity.id)) {
          this.historyPolylines.get(entity.id)!.removeFrom(this.map);
          this.historyPolylines.delete(entity.id);
        }
      } else {
        const latlngs = entity.path.map(
          (p) => [p.lat, p.lng] as [number, number],
        );
        const color = this.pathColor(entity);
        if (!this.polylines.has(entity.id)) {
          const poly = L.polyline(latlngs, {
            color,
            weight: 2,
            opacity: 0.7,
          }).addTo(this.map);
          this.polylines.set(entity.id, poly);
        } else {
          this.polylines.get(entity.id)!.setLatLngs(latlngs);
        }

        // Handle Historical Pathing for individual suspects
        if (this.targetSuspectId && entity.historicalPath) {
          const historyLatLngs = entity.historicalPath.map((segment) =>
            segment.map((p) => [p.lat, p.lng] as [number, number]),
          );
          if (!this.historyPolylines.has(entity.id)) {
            const historyPoly = L.polyline(historyLatLngs, {
              color,
              weight: 4,
              opacity: 0.8,
              dashArray: '8, 12',
            }).addTo(this.map);
            this.historyPolylines.set(entity.id, historyPoly);
          } else {
            this.historyPolylines.get(entity.id)!.setLatLngs(historyLatLngs);
          }
        }
      }
    });
  }

  private flashCriminal(id: string): void {
    const marker = this.markers.get(id);
    if (marker) {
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

    // Assign distinct colors for different suspects
    switch (entity.id) {
      case 'S001':
        return '#f97316'; // Orange
      case 'S002':
        return '#3b82f6'; // Blue
      case 'S003':
        return '#14b8a6'; // Teal
      case 'S004':
        return '#10b981'; // Green
      case 'S005':
        return '#8b5cf6'; // Purple
      default:
        return '#64748b'; // Slate fallback
    }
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
