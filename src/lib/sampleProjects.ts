import type { ProjectInput } from './types';

export interface SampleRequestTemplate {
  id: string;
  label: string;
  industry: string;
  input: ProjectInput;
}

export const SAMPLE_REQUESTS: SampleRequestTemplate[] = [
  {
    id: 'warehouse-inventory',
    label: 'Warehouse Inventory Dashboard',
    industry: 'Manufacturing & Logistics',
    input: {
      projectName: 'Warehouse Inventory Dashboard Modernization',
      clientName: 'Apex Industrial Logistics',
      description:
        'We need a modern, user-friendly dashboard to replace our aging spreadsheet process across 3 regional warehouses. Managers should track stock levels in real-time and get fast alerts when raw material SKUs fall below reorder thresholds. It needs to be secure, affordable, and easy to use for floor supervisors working on tablets.',
      requirements:
        '- Import daily stock snapshots from our existing ERP via CSV export or API sync.\n- Warehouse supervisors must scan barcode/QR labels and log quantity adjustments.\n- Export weekly inventory valuation reports as PDF and Excel.\n- Provide role-based access for Admin, Warehouse Manager, and Floor Supervisor.\n- Make the interface mobile-friendly and high performance during shift changes.\n- We want to roll this out ASAP without disrupting daily dispatch operations.',
    },
  },
  {
    id: 'supplier-audit-portal',
    label: 'Supplier Quality Audit Portal',
    industry: 'Supply Chain & Compliance',
    input: {
      projectName: 'Supplier Quality Audit Portal',
      clientName: 'Meridian Precision Manufacturing',
      description:
        'Our quality assurance team needs a simple, modern portal where approved suppliers upload compliance certificates and respond to monthly audit checklists. Right now everything happens over scattered email threads, so we lose visibility into expiring certificates.',
      requirements:
        '- Support automated email reminders 30 days before a supplier certificate expires.\n- Quality engineers review uploaded PDFs and approve or reject with comments.\n- Keep an audit log of every submission and approval timestamp.\n- Dashboard showing overdue corrective actions grouped by plant location.\n- Needs to be secure, intuitive, and scalable as we add more vendors next year.\n- Seamless connection with our internal procurement tool would be nice.',
    },
  },
  {
    id: 'field-service-dispatch',
    label: 'Field Service Dispatch App',
    industry: 'Industrial Maintenance',
    input: {
      projectName: 'Field Service Dispatch & Work Order System',
      clientName: 'Kestrel Facilities Group',
      description:
        'We manage 45 maintenance technicians servicing HVAC and electrical assets across commercial sites. We need a fast, low-cost scheduling and work order system that makes dispatching easy to use and eliminates paper job sheets.',
      requirements:
        '- Dispatchers create, assign, and reschedule work orders on a calendar view.\n- Technicians view daily tickets, upload before/after site photos, and capture customer sign-off signatures.\n- Generate invoice-ready job summaries as PDF after ticket completion.\n- Target pilot launch by Q3 2027 with 12 technicians and full rollout 6 weeks later.\n- Approved initial build budget is $48,000 USD.\n- System should be robust and flexible for future preventive maintenance checklists.',
    },
  },
];
