import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SEED_USERS = [
  { email: 'super@stratos.test',  name: 'Sadie Super',   role: 'super_admin', password: 'password123' },
  { email: 'admin@stratos.test',  name: 'Arjun Admin',   role: 'admin',       password: 'password123' },
  { email: 'ella@stratos.test',   name: 'Ella Employee', role: 'user',        password: 'password123' },
  { email: 'miguel@stratos.test', name: 'Miguel User',   role: 'user',        password: 'password123' },
  { email: 'jamie@stratos.test',  name: 'Jamie Jones',   role: 'user',        password: 'password123' }
];

type StatusSeed = {
  name: string;
  category: 'open' | 'in_progress' | 'resolved' | 'closed';
  color: string;
  isDefault?: boolean;
};

type TransitionSeed = {
  from: string;
  to: string;
  label: string;
  color?: string;
  requiresComment?: boolean;
  requiresConfirmation?: boolean;
  requiresAssignee?: boolean;
};

type WorkflowSeed = {
  name: string;
  description: string;
  statuses: StatusSeed[];
  transitions: TransitionSeed[];
};

const WORKFLOWS: WorkflowSeed[] = [
  {
    name: 'Customer Complaint',
    description: 'General customer complaints and issues.',
    statuses: [
      { name: 'New',                   category: 'open',        color: '#3b82f6', isDefault: true },
      { name: 'Investigating',         category: 'in_progress', color: '#f59e0b' },
      { name: 'Waiting for Customer',  category: 'in_progress', color: '#a855f7' },
      { name: 'Resolved',              category: 'resolved',    color: '#10b981' },
      { name: 'Closed',                category: 'closed',      color: '#64748b' }
    ],
    transitions: [
      { from: 'New',                  to: 'Investigating',        label: 'Start Investigation',  color: '#345bff' },
      { from: 'New',                  to: 'Closed',               label: 'Close',                color: '#64748b', requiresComment: true, requiresConfirmation: true },
      { from: 'Investigating',        to: 'Waiting for Customer', label: 'Need Customer Info',   color: '#a855f7' },
      { from: 'Investigating',        to: 'Resolved',             label: 'Mark Resolved',        color: '#10b981', requiresComment: true },
      { from: 'Waiting for Customer', to: 'Investigating',        label: 'Customer Replied',     color: '#345bff' },
      { from: 'Waiting for Customer', to: 'Closed',               label: 'Close (No Response)',  color: '#64748b', requiresConfirmation: true },
      { from: 'Resolved',             to: 'Closed',               label: 'Close Ticket',         color: '#64748b' },
      { from: 'Resolved',             to: 'Investigating',        label: 'Reopen',               color: '#f59e0b', requiresComment: true }
    ]
  },
  {
    name: 'Refund Request',
    description: 'Refund approvals and payouts.',
    statuses: [
      { name: 'New',          category: 'open',        color: '#3b82f6', isDefault: true },
      { name: 'Under Review', category: 'in_progress', color: '#f59e0b' },
      { name: 'Approved',     category: 'in_progress', color: '#22c55e' },
      { name: 'Rejected',     category: 'resolved',    color: '#ef4444' },
      { name: 'Refunded',     category: 'resolved',    color: '#10b981' },
      { name: 'Closed',       category: 'closed',      color: '#64748b' }
    ],
    transitions: [
      { from: 'New',          to: 'Under Review', label: 'Review',         color: '#345bff' },
      { from: 'New',          to: 'Rejected',     label: 'Reject',         color: '#ef4444', requiresComment: true, requiresConfirmation: true },
      { from: 'Under Review', to: 'Approved',     label: 'Approve Refund', color: '#22c55e', requiresComment: true },
      { from: 'Under Review', to: 'Rejected',     label: 'Reject Request', color: '#ef4444', requiresComment: true, requiresConfirmation: true },
      { from: 'Approved',     to: 'Refunded',     label: 'Mark as Paid',   color: '#10b981', requiresComment: true },
      { from: 'Refunded',     to: 'Closed',       label: 'Close Ticket',   color: '#64748b' },
      { from: 'Rejected',     to: 'Closed',       label: 'Close Ticket',   color: '#64748b' }
    ]
  },
  {
    name: 'Delivery Concern',
    description: 'Shipping and courier problems.',
    statuses: [
      { name: 'New',               category: 'open',        color: '#3b82f6', isDefault: true },
      { name: 'Checking Courier',  category: 'in_progress', color: '#f59e0b' },
      { name: 'Coordinating',      category: 'in_progress', color: '#a855f7' },
      { name: 'Resolved',          category: 'resolved',    color: '#10b981' },
      { name: 'Closed',            category: 'closed',      color: '#64748b' }
    ],
    transitions: [
      { from: 'New',              to: 'Checking Courier', label: 'Check Courier',  color: '#345bff' },
      { from: 'Checking Courier', to: 'Coordinating',     label: 'Coordinate',     color: '#a855f7' },
      { from: 'Coordinating',     to: 'Resolved',         label: 'Mark Resolved',  color: '#10b981', requiresComment: true },
      { from: 'Checking Courier', to: 'Resolved',         label: 'Mark Resolved',  color: '#10b981', requiresComment: true },
      { from: 'Resolved',         to: 'Closed',           label: 'Close Ticket',   color: '#64748b' }
    ]
  },
  {
    name: 'Technical Support',
    description: 'Product and technical issues.',
    statuses: [
      { name: 'New',            category: 'open',        color: '#3b82f6', isDefault: true },
      { name: 'In Progress',    category: 'in_progress', color: '#f59e0b' },
      { name: 'Escalated',      category: 'in_progress', color: '#ef4444' },
      { name: 'Resolved',       category: 'resolved',    color: '#10b981' },
      { name: 'Closed',         category: 'closed',      color: '#64748b' }
    ],
    transitions: [
      { from: 'New',          to: 'In Progress', label: 'Start',      color: '#345bff' },
      { from: 'In Progress',  to: 'Escalated',   label: 'Escalate',   color: '#ef4444', requiresComment: true },
      { from: 'In Progress',  to: 'Resolved',    label: 'Resolve',    color: '#10b981', requiresComment: true },
      { from: 'Escalated',    to: 'In Progress', label: 'Send Back',  color: '#f59e0b' },
      { from: 'Escalated',    to: 'Resolved',    label: 'Resolve',    color: '#10b981', requiresComment: true },
      { from: 'Resolved',     to: 'Closed',      label: 'Close',      color: '#64748b' },
      { from: 'Resolved',     to: 'In Progress', label: 'Reopen',     color: '#f59e0b', requiresComment: true }
    ]
  }
];

const STAFF = [
  { name: 'Ava Dela Cruz',  role: 'Support Lead',     team: 'Customer Care' },
  { name: 'Miguel Santos',  role: 'Support Agent',    team: 'Customer Care' },
  { name: 'Noelle Reyes',   role: 'Support Agent',    team: 'Customer Care' },
  { name: 'Diego Cabrera',  role: 'Refunds Officer',  team: 'Finance' },
  { name: 'Isabel Ocampo',  role: 'Logistics Coord.', team: 'Operations' },
  { name: 'Rafael Tan',     role: 'Tech Specialist',  team: 'Technical' }
];

const TAGS = [
  { name: 'VIP',         color: '#f59e0b' },
  { name: 'Repeat',      color: '#a855f7' },
  { name: 'High Value',  color: '#10b981' },
  { name: 'Fragile',     color: '#ef4444' },
  { name: 'New Customer',color: '#3b82f6' }
];

async function nextTicketNumber() {
  const c = await prisma.counter.upsert({
    where: { key: 'ticket' },
    update: { value: { increment: 1 } },
    create: { key: 'ticket', value: 1 }
  });
  return `TCK-${String(c.value).padStart(5, '0')}`;
}

async function main() {
  console.log('Seeding StratosFlow...');

  // Wipe everything in dependency order
  await prisma.ticketActivity.deleteMany();
  await prisma.ticketComment.deleteMany();
  await prisma.ticketTag.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.workflowTransition.deleteMany();
  await prisma.workflowStatus.deleteMany();
  await prisma.workflow.deleteMany();
  await prisma.staffMember.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.counter.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // Sample login users
  const usersByEmail: Record<string, { id: string; name: string; email: string }> = {};
  for (const u of SEED_USERS) {
    const hashed = await bcrypt.hash(u.password, 10);
    const created = await prisma.user.create({
      data: { email: u.email, name: u.name, role: u.role, password: hashed }
    });
    usersByEmail[u.email] = { id: created.id, name: created.name!, email: created.email };
  }

  // Staff
  const staffRecords = [];
  for (const s of STAFF) {
    staffRecords.push(await prisma.staffMember.create({ data: s }));
  }

  // Tags
  for (const t of TAGS) {
    await prisma.tag.create({ data: t });
  }

  // Workflows + statuses + transitions
  const workflowsByName: Record<string, { id: string; statusByName: Record<string, string> }> = {};
  for (const wf of WORKFLOWS) {
    const created = await prisma.workflow.create({
      data: { name: wf.name, description: wf.description }
    });
    const statusByName: Record<string, string> = {};
    for (let i = 0; i < wf.statuses.length; i++) {
      const s = wf.statuses[i];
      const st = await prisma.workflowStatus.create({
        data: {
          workflowId: created.id,
          name: s.name,
          orderIndex: i,
          category: s.category,
          color: s.color,
          isDefault: !!s.isDefault
        }
      });
      statusByName[s.name] = st.id;
    }
    for (let i = 0; i < wf.transitions.length; i++) {
      const tr = wf.transitions[i];
      await prisma.workflowTransition.create({
        data: {
          workflowId: created.id,
          fromStatusId: statusByName[tr.from],
          toStatusId: statusByName[tr.to],
          buttonLabel: tr.label,
          buttonColor: tr.color ?? '#345bff',
          requiresComment: !!tr.requiresComment,
          requiresConfirmation: !!tr.requiresConfirmation,
          requiresAssignee: !!tr.requiresAssignee,
          sortOrder: i
        }
      });
    }
    workflowsByName[wf.name] = { id: created.id, statusByName };
  }

  // Sample tickets
  const complaint = workflowsByName['Customer Complaint'];
  const refund    = workflowsByName['Refund Request'];
  const delivery  = workflowsByName['Delivery Concern'];
  const tech      = workflowsByName['Technical Support'];

  type SampleTicket = {
    subject: string;
    description: string;
    creatorEmail: string;
    customerName?: string;
    customerContact?: string;
    workflowName: string;
    statusName: string;
    priority: string;
    assigneeIdx?: number;
    sourceChannel?: string;
    orderId?: string;
    productName?: string;
    company?: string;
    comments?: { author: string; body: string; internal?: boolean }[];
  };

  const samples: SampleTicket[] = [
    {
      subject: 'Order arrived damaged',
      description: 'The box was crushed and the unit is scratched. I would like a replacement.',
      creatorEmail: 'ella@stratos.test',
      workflowName: 'Customer Complaint',
      statusName: 'Investigating',
      priority: 'high',
      assigneeIdx: 0,
      orderId: 'ORD-48210',
      productName: 'Wireless Earbuds X2',
      comments: [
        { author: 'Ava Dela Cruz', body: 'Reached out to the warehouse for photos of packing.' },
        { author: 'Ella Employee', body: 'Sent additional photos of the damage.' }
      ]
    },
    {
      subject: 'Refund for double charge',
      description: 'I was billed twice on my card. I need a refund for the duplicate.',
      creatorEmail: 'miguel@stratos.test',
      workflowName: 'Refund Request',
      statusName: 'Under Review',
      priority: 'urgent',
      assigneeIdx: 3,
      orderId: 'ORD-48233',
      comments: [
        { author: 'Diego Cabrera', body: 'Verifying transaction in payment gateway.', internal: true }
      ]
    },
    {
      subject: 'Courier lost the parcel',
      description: 'Tracking stopped updating 4 days ago. I have not received the package.',
      creatorEmail: 'jamie@stratos.test',
      workflowName: 'Delivery Concern',
      statusName: 'Checking Courier',
      priority: 'high',
      assigneeIdx: 4,
      orderId: 'ORD-48155',
      productName: 'Smart Coffee Maker'
    },
    {
      subject: 'App crashes on checkout',
      description: 'Whenever I try to check out, the app crashes on the confirm step.',
      creatorEmail: 'ella@stratos.test',
      workflowName: 'Technical Support',
      statusName: 'Escalated',
      priority: 'urgent',
      assigneeIdx: 5,
      productName: 'StratosShop iOS',
      comments: [
        { author: 'Rafael Tan', body: 'Reproduced on iOS 17.4 only. Escalating to dev team.', internal: true }
      ]
    },
    {
      subject: 'Wrong item shipped',
      description: 'Received the Bluetooth speaker instead of the noise-cancelling headphones.',
      creatorEmail: 'miguel@stratos.test',
      workflowName: 'Customer Complaint',
      statusName: 'New',
      priority: 'normal',
      orderId: 'ORD-48299',
      productName: 'NC Headphones Pro'
    },
    {
      subject: 'Request refund — duplicate order',
      description: 'Accidentally placed the same order twice. Please refund one.',
      creatorEmail: 'jamie@stratos.test',
      workflowName: 'Refund Request',
      statusName: 'New',
      priority: 'normal',
      orderId: 'ORD-48301'
    },
    {
      subject: 'Missing accessories in box',
      description: 'The charger and cable were not included in the shipment.',
      creatorEmail: 'ella@stratos.test',
      workflowName: 'Delivery Concern',
      statusName: 'Coordinating',
      priority: 'normal',
      assigneeIdx: 4,
      orderId: 'ORD-48147'
    },
    {
      subject: 'Login 2FA not sending',
      description: 'Not receiving SMS codes for login.',
      creatorEmail: 'miguel@stratos.test',
      workflowName: 'Technical Support',
      statusName: 'Resolved',
      priority: 'normal',
      assigneeIdx: 5,
      comments: [
        { author: 'Rafael Tan', body: 'Carrier blocking. Advised alternate email 2FA.' }
      ]
    }
  ];

  for (const s of samples) {
    const wf = workflowsByName[s.workflowName];
    const statusId = wf.statusByName[s.statusName];
    const number = await nextTicketNumber();
    const assignee = s.assigneeIdx !== undefined ? staffRecords[s.assigneeIdx] : null;
    const creator = usersByEmail[s.creatorEmail];

    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber: number,
        subject: s.subject,
        description: s.description,
        creatorUserId: creator?.id,
        customerName: s.customerName ?? creator?.name ?? 'Unknown',
        customerContact: s.customerContact ?? creator?.email,
        workflowId: wf.id,
        currentStatusId: statusId,
        priority: s.priority,
        assigneeId: assignee?.id,
        sourceChannel: s.sourceChannel ?? 'website',
        orderId: s.orderId,
        productName: s.productName,
        company: s.company
      }
    });

    await prisma.ticketActivity.create({
      data: {
        ticketId: ticket.id,
        actionType: 'created',
        actionLabel: 'Ticket created',
        actorName: 'System'
      }
    });

    if (assignee) {
      await prisma.ticketActivity.create({
        data: {
          ticketId: ticket.id,
          actionType: 'assigned',
          actionLabel: `Assigned to ${assignee.name}`,
          actorName: 'System',
          newValue: assignee.id
        }
      });
    }

    if (s.statusName !== Object.keys(wf.statusByName)[0]) {
      await prisma.ticketActivity.create({
        data: {
          ticketId: ticket.id,
          actionType: 'status_changed',
          actionLabel: `Status set to ${s.statusName}`,
          actorName: 'System',
          newValue: statusId
        }
      });
    }

    if (s.comments) {
      for (const c of s.comments) {
        await prisma.ticketComment.create({
          data: {
            ticketId: ticket.id,
            authorName: c.author,
            body: c.body,
            isInternal: !!c.internal
          }
        });
        await prisma.ticketActivity.create({
          data: {
            ticketId: ticket.id,
            actionType: 'comment_added',
            actionLabel: `Comment by ${c.author}`,
            actorName: c.author
          }
        });
      }
    }
  }

  console.log('Seed complete.');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
