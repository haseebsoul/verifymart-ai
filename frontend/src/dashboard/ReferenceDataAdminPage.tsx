import { ReferenceDataAdminSection } from './ReferenceDataAdminSection';

export function ReferenceDataAdminPage() {
  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div>
        <span className="eyebrow">ADMINISTRATION / REFERENCE DATA</span>
        <h1>Hubs & <em>tariffs.</em></h1>
        <p>Maintain the local demonstration's hub map and illustrative tariff assumptions.</p>
      </div>
      <span className="mini-tag">Local demo data</span>
    </div>
    <ReferenceDataAdminSection />
  </div>;
}
