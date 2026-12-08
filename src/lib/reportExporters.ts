import {
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Campaign,
  CampaignPost,
  Classroom,
  SimulatedAnalytics,
} from '../types/campaign';
import {
  BUSINESS_PURPOSE_LABELS,
  POST_FORMAT_LABELS,
  resolveAssetUrl,
  SIMULATED_PLATFORMS,
  UNIT8_CRITERIA_INDEX,
} from './constants';
import { aggregateCampaignMetrics, calculateSeoPracticeEstimate } from './simulationEngine';

interface ReportBundle {
  campaign: Campaign;
  classroom?: Classroom;
  posts: CampaignPost[];
  analyticsByPost: Record<string, SimulatedAnalytics>;
}

/**
 * Loads an image URL (JPG, PNG, SVG, or Data URL) and renders it to a clean PNG Data URL + Uint8Array
 * so both DOCX and jsPDF can embed post visual snapshots reliably.
 */
async function rasteriseImageToPng(
  url: string,
  maxWidth = 420,
  maxHeight = 260,
): Promise<{ dataUrl: string; bytes: Uint8Array; width: number; height: number } | null> {
  if (!url) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = resolveAssetUrl(url, '');
    });

    const ratio = Math.min(maxWidth / Math.max(1, img.naturalWidth || maxWidth), maxHeight / Math.max(1, img.naturalHeight || maxHeight), 1);
    const width = Math.max(80, Math.round((img.naturalWidth || maxWidth) * ratio));
    const height = Math.max(60, Math.round((img.naturalHeight || maxHeight) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { dataUrl, bytes, width, height };
  } catch {
    return null;
  }
}

function safeFileSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

const STUDENT_PLACEHOLDER =
  '[STUDENT ANALYSIS REQUIRED — Write your own evaluation here before submitting Unit 8 Assignment 2.]';

function formatStudentField(val: string): string {
  return val.trim().length > 0 ? val.trim() : STUDENT_PLACEHOLDER;
}

/**
 * Generates and downloads an editable Microsoft Word (.docx) evidence report.
 */
export async function exportEvidenceDocx(bundle: ReportBundle): Promise<void> {
  const { campaign, classroom, posts, analyticsByPost } = bundle;
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const totals = aggregateCampaignMetrics(publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean));
  const seoEstimate = calculateSeoPracticeEstimate(campaign, posts);

  const heading = (text: string) =>
    new Paragraph({
      text,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 120 },
    });

  const labelPara = (label: string, value: string, tag?: 'AUTO' | 'STUDENT') =>
    new Paragraph({
      spacing: { after: 90 },
      children: [
        ...(tag
          ? [
              new TextRun({
                text: tag === 'AUTO' ? '[Collected Fact] ' : '[Student Analysis] ',
                bold: true,
                color: tag === 'AUTO' ? '1E2D45' : 'B85D3B',
                size: 18,
              }),
            ]
          : []),
        new TextRun({ text: `${label}: `, bold: true }),
        new TextRun({ text: value || 'Not yet recorded' }),
      ],
    });

  const calloutBox = (title: string, body: string, fillHex = 'FAF7F2') =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: fillHex },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: 'D8CBBF' },
                bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D8CBBF' },
                left: { style: BorderStyle.SINGLE, size: 18, color: 'B85D3B' },
                right: { style: BorderStyle.SINGLE, size: 6, color: 'D8CBBF' },
              },
              children: [
                new Paragraph({
                  spacing: { before: 80, after: 60 },
                  children: [new TextRun({ text: title, bold: true, color: '2C1E18' })],
                }),
                new Paragraph({
                  spacing: { after: 80 },
                  children: [new TextRun({ text: body })],
                }),
              ],
            }),
          ],
        }),
      ],
    });

  const makeSimpleTable = (headers: string[], rows: string[][]) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: headers.map(
            (h) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: '1E2D45' },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 19 })],
                  }),
                ],
              }),
          ),
        }),
        ...rows.map(
          (r) =>
            new TableRow({
              children: r.map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: cell || '—', size: 19 })] })],
                  }),
              ),
            }),
        ),
      ],
    });

  // Pre-rasterise post snapshots
  const postBlocks: (Paragraph | Table)[] = [];
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const sim = analyticsByPost[p.id];
    const imgData = await rasteriseImageToPng(p.mediaUrl, 340, 210);

    postBlocks.push(
      new Paragraph({
        text: `Post ${i + 1}: ${SIMULATED_PLATFORMS[p.platform].name} — ${POST_FORMAT_LABELS[p.format]} (${p.status.toUpperCase()})`,
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 200, after: 80 },
      }),
    );

    if (imgData) {
      postBlocks.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new ImageRun({
              type: 'png',
              data: imgData.bytes,
              transformation: { width: Math.min(340, imgData.width), height: Math.min(210, imgData.height) },
            }),
          ],
        }),
      );
    }

    postBlocks.push(
      labelPara('Planned Date & Time', new Date(p.plannedAt).toLocaleString('en-GB'), 'AUTO'),
      labelPara('Business Purpose', BUSINESS_PURPOSE_LABELS[p.businessPurpose], 'AUTO'),
      labelPara('Caption', p.caption, 'AUTO'),
      labelPara('Call to Action', p.callToAction, 'AUTO'),
      labelPara('Unit 15 Website Link', p.websiteLink || 'None included', 'AUTO'),
      labelPara('Hashtags & Keywords', `${p.hashtags.join(' ')} | Keywords: ${p.keywords.join(', ')}`, 'AUTO'),
      labelPara(
        'Simulated Learning Metrics (NOT real platform analytics)',
        sim
          ? `Reach: ${sim.estimatedReach} | Views: ${sim.estimatedViews} | Likes: ${sim.likes} | Comments: ${sim.comments} | Shares: ${sim.shares} | Website Clicks: ${sim.websiteClicks} | Engagement Rate: ${sim.engagementRate}%`
          : 'Not calculated',
        'AUTO',
      ),
    );
  }

  const allPeerFeedback = posts.flatMap((p) =>
    p.peerFeedback
      .filter((pf) => !pf.isHiddenByTeacher)
      .map((pf) => [
        pf.reviewerName,
        `${SIMULATED_PLATFORMS[p.platform].name} (${POST_FORMAT_LABELS[p.format]})`,
        `${pf.suitsAudience ? 'Yes' : 'Needs work'} / ${pf.suitsObjective ? 'Yes' : 'Needs work'}`,
        `Strength: ${pf.strengthNote} | Suggestion: ${pf.suggestionNote}`,
      ]),
  );

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'Campaign Studio — Unit 8 Assignment 2 Evidence Report',
            heading: HeadingLevel.TITLE,
            spacing: { after: 100 },
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: 'IMPORTANT NOTICE: This report organises automatically collected facts from Campaign Studio alongside clearly marked prompts for student-written analysis. All campaign analytics are SIMULATED LEARNING DATA and do not represent real social media metrics or an awarded grade.',
                italics: true,
                color: '8F4326',
                size: 19,
              }),
            ],
          }),

          // 1. Student & Café Overview
          heading('1. Student, Class & Café Profile'),
          labelPara('Student Name', campaign.ownerName, 'AUTO'),
          labelPara('Class & Join Code', classroom ? `${classroom.name} (${classroom.joinCode})` : 'Not assigned', 'AUTO'),
          labelPara('Café Name', campaign.cafeProfile.cafeName, 'AUTO'),
          labelPara('Location', campaign.cafeProfile.location, 'AUTO'),
          labelPara('Unit 15 Website URL', campaign.cafeProfile.websiteUrl, 'AUTO'),
          labelPara('Café Description', campaign.cafeProfile.description, 'AUTO'),
          labelPara('Products & Services (GBP £)', campaign.cafeProfile.productsServices.join('; '), 'AUTO'),
          labelPara('Campaign Title & Dates', `${campaign.title} (${campaign.startDate} to ${campaign.endDate})`, 'AUTO'),

          // 2. Objectives & Targets
          heading('2. Business Requirements, Objectives & Measurable Targets (B.P3 / B.M2)'),
          labelPara('Business Requirements', campaign.businessRequirements, 'STUDENT'),
          labelPara('Campaign Purpose', campaign.campaignPurpose, 'STUDENT'),
          labelPara('Purpose Justification', campaign.purposeJustification, 'STUDENT'),
          labelPara('Primary Objective', campaign.primaryObjective, 'AUTO'),
          labelPara('Objective Justification', campaign.objectiveJustification, 'STUDENT'),
          makeSimpleTable(
            ['Target Metric', 'Target Value', 'Student Rationale'],
            campaign.targets.map((t) => [t.label, `${t.targetValue} ${t.unit}`, t.rationale]),
          ),

          // 3. Target Audience
          heading('3. Target Audience Profile (B.P3 / B.M2)'),
          labelPara('Age Range', campaign.targetAudience.ageRange, 'AUTO'),
          labelPara('Location', campaign.targetAudience.location, 'AUTO'),
          labelPara('Interests', campaign.targetAudience.interests, 'AUTO'),
          labelPara('Customer Needs', campaign.targetAudience.needs, 'AUTO'),
          labelPara('Likely Online Behaviour', campaign.targetAudience.onlineBehaviour, 'AUTO'),
          labelPara('Why This Audience Suits the Café', formatStudentField(campaign.targetAudience.justification), 'STUDENT'),

          // 4. Platform Strategy & Plan
          heading('4. Platform Choices, Keywords, Legal/Ethical Rules & Risks (B.P3 / B.M2)'),
          makeSimpleTable(
            ['Simulated Platform', 'Posting Frequency', 'Content Focus', 'Student Justification'],
            campaign.platforms.map((pl) => [
              SIMULATED_PLATFORMS[pl.platform].name,
              pl.postingFrequency,
              pl.contentFocus,
              pl.reason || STUDENT_PLACEHOLDER,
            ]),
          ),
          new Paragraph({ text: '', spacing: { after: 80 } }),
          labelPara('Keywords', campaign.keywords.join(', '), 'AUTO'),
          labelPara('Hashtags', campaign.hashtags.join(' '), 'AUTO'),
          labelPara('Keyword & Hashtag Justification', formatStudentField(campaign.keywordJustification), 'STUDENT'),
          labelPara('Responsibilities & Timescales', formatStudentField(campaign.responsibilitiesTimescales), 'STUDENT'),
          labelPara('Legal & Ethical Considerations', formatStudentField(campaign.legalEthicalConsiderations), 'STUDENT'),
          labelPara('Links Between Social Media & Unit 15 Website', formatStudentField(campaign.unit15WebsiteLinks), 'STUDENT'),
          makeSimpleTable(
            ['Risk Category', 'Risk Description', 'Planned Mitigation'],
            campaign.risks.length
              ? campaign.risks.map((r) => [r.category, r.riskDescription, r.mitigation])
              : [['No risks recorded', 'Add campaign risks in Campaign Plan', '—']],
          ),

          // 5. Posts & Snapshots
          heading('5. Content Schedule, Simulated Posts & Visual Snapshots (C.P5)'),
          ...postBlocks,

          // 6. Peer Feedback & AI Coach Decision Log
          heading('6. Peer Feedback & AI Coach Decision History (B.P4 / C.M3)'),
          makeSimpleTable(
            ['Classmate Reviewer', 'Post', 'Audience / Objective Fit', 'Constructive Feedback'],
            allPeerFeedback.length ? allPeerFeedback : [['None recorded yet', '—', '—', '—']],
          ),
          new Paragraph({ text: '', spacing: { after: 100 } }),
          makeSimpleTable(
            ['Criterion & Focus', 'Source', 'Coach Suggestions', 'Student Decision & Own Explanation'],
            campaign.aiFeedback.length
              ? campaign.aiFeedback.map((f) => [
                  `${f.criterionTag} — ${f.focusArea}`,
                  f.sourceMode === 'gemini' ? 'Gemini Coach' : 'Demo Feedback Mode',
                  f.improvements.join(' | '),
                  `${f.studentDecision.toUpperCase()}: ${f.studentExplanation || STUDENT_PLACEHOLDER}`,
                ])
              : [['No AI Coach records', '—', '—', '—']],
          ),

          // 7. Campaign Versions & Change History
          heading('7. Campaign Versions & Optimisation History (C.P7 / C.M3)'),
          makeSimpleTable(
            ['Version & Stage', 'Date', 'Summary of Changes', 'Simulated Totals (Reach / Clicks / Eng.)'],
            campaign.versions.length
              ? campaign.versions.map((v) => [
                  `v${v.versionNumber} — ${v.stageLabel}`,
                  new Date(v.createdAt).toLocaleDateString('en-GB'),
                  v.summaryOfChanges,
                  `Reach ${v.simulatedTotals.estimatedReach} | Clicks ${v.simulatedTotals.websiteClicks} | Eng. ${v.simulatedTotals.avgEngagementRate}%`,
                ])
              : [['No versions saved yet', '—', '—', '—']],
          ),

          // 8. Simulated Analytics & SEO
          heading('8. Simulated Analytics & SEO Evidence (C.P6)'),
          calloutBox(
            'SIMULATED LEARNING DATA NOTICE',
            `Published simulated posts: ${publishedPosts.length} | Total Simulated Reach: ${totals.estimatedReach} | Simulated Views: ${totals.estimatedViews} | Simulated Website Clicks: ${totals.websiteClicks} | Avg. Simulated Engagement Rate: ${totals.avgEngagementRate}%. All metrics are deterministic educational estimates and NOT real platform analytics.`,
            'FFF8E7',
          ),
          new Paragraph({ text: '', spacing: { after: 80 } }),
          labelPara('Student Analytics Interpretation (Why results happened)', formatStudentField(campaign.analyticsInterpretation), 'STUDENT'),
          labelPara('SEO Practice Score (Learning Estimate — NOT a real Google ranking)', `${seoEstimate.score}% — ${seoEstimate.label}`, 'AUTO'),
          labelPara('Planned SEO Improvements', formatStudentField(campaign.seo.plannedImprovements), 'STUDENT'),
          makeSimpleTable(
            ['Date Checked', 'Search Query', 'Search Engine', 'Observed Real Position & Notes'],
            campaign.seo.realRankingEvidence.length
              ? campaign.seo.realRankingEvidence.map((r) => [
                  r.dateChecked,
                  r.searchQuery,
                  r.searchEngine,
                  `${r.observedPosition}${r.evidenceNotes ? ` — ${r.evidenceNotes}` : ''}`,
                ])
              : [['[Add real search check date]', '[Query tested manually]', 'Google UK', '[Record real observed position & screenshot reference]']],
          ),

          // 9. Unit 8 Criteria Evidence Index
          heading('9. Unit 8 Assignment 2 Criteria Evidence Index'),
          makeSimpleTable(
            ['Criterion', 'Focus Area', 'Where Evidence Appears in This Report'],
            UNIT8_CRITERIA_INDEX.map((c) => [c.code, c.area, c.evidenceSources]),
          ),

          // 10. Student Reflection & Evaluation (Student-Written Analysis Only)
          heading('10. Student Reflection & Evaluation (Student Analysis Required — BC.D2 / BC.D3)'),
          calloutBox(
            'Complete in Your Own Words',
            'Campaign Studio never writes your final evaluation for you. Expand and refine each reflection prompt below in Word before submitting your work.',
            'F3ECE4',
          ),
          new Paragraph({ text: '', spacing: { after: 80 } }),
          labelPara('1. Feedback received', formatStudentField(campaign.reflection.feedbackReceived), 'STUDENT'),
          labelPara('2. Changes made', formatStudentField(campaign.reflection.changesMade), 'STUDENT'),
          labelPara('3. What I chose not to change and why', formatStudentField(campaign.reflection.notChangedAndWhy), 'STUDENT'),
          labelPara('4. What worked and what did not', formatStudentField(campaign.reflection.whatWorkedAndNot), 'STUDENT'),
          labelPara('5. Whether measurable targets were met', formatStudentField(campaign.reflection.targetsMetAnalysis), 'STUDENT'),
          labelPara('6. How well audience engagement matched my target audience', formatStudentField(campaign.reflection.audienceMatchAnalysis), 'STUDENT'),
          labelPara('7. What I would do differently next time', formatStudentField(campaign.reflection.doDifferentlyNextTime), 'STUDENT'),
          labelPara('8. How I demonstrated responsibility, creativity & self-management', formatStudentField(campaign.reflection.responsibilityCreativitySelfMgmt), 'STUDENT'),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `CampaignStudio-Unit8-${safeFileSlug(campaign.cafeProfile.cafeName)}.docx`);
}

/**
 * Generates and downloads a formatted fixed PDF evidence report.
 */
export async function exportEvidencePdf(bundle: ReportBundle): Promise<void> {
  const { campaign, classroom, posts, analyticsByPost } = bundle;
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const totals = aggregateCampaignMetrics(publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean));
  const seoEstimate = calculateSeoPracticeEstimate(campaign, posts);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(44);
    doc.setFillColor(30, 45, 69);
    doc.rect(margin, y, contentWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(title, margin + 8, y + 16);
    doc.setTextColor(44, 30, 24);
    y += 34;
  };

  const addField = (label: string, value: string, tag: 'AUTO' | 'STUDENT') => {
    const prefix = tag === 'AUTO' ? '[Collected Fact] ' : '[Student Analysis] ';
    const fullText = `${prefix}${label}: ${value || 'Not yet recorded'}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(fullText, contentWidth);
    ensureSpace(lines.length * 13 + 8);
    if (tag === 'STUDENT' && value.includes('STUDENT ANALYSIS REQUIRED')) {
      doc.setTextColor(143, 67, 38);
    } else {
      doc.setTextColor(44, 30, 24);
    }
    doc.text(lines, margin, y);
    y += lines.length * 13 + 5;
    doc.setTextColor(44, 30, 24);
  };

  // Header banner
  doc.setFillColor(184, 93, 59);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Campaign Studio — Unit 8 Evidence Report', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${campaign.cafeProfile.cafeName} | Student: ${campaign.ownerName} | Class: ${classroom?.name || 'BTEC Level 3'}`,
    margin,
    56,
  );
  doc.setFontSize(8.5);
  doc.text(
    'SIMULATED LEARNING DATA ONLY — Not real platform analytics. Does not award or imply a BTEC grade.',
    margin,
    72,
  );
  y = 104;
  doc.setTextColor(44, 30, 24);

  // 1. Overview & Objectives
  addSectionTitle('1. Café Profile, Campaign Overview & Objectives');
  addField('Unit 15 Website URL', campaign.cafeProfile.websiteUrl, 'AUTO');
  addField('Location & Products', `${campaign.cafeProfile.location} — ${campaign.cafeProfile.productsServices.join('; ')}`, 'AUTO');
  addField('Campaign Title & Dates', `${campaign.title} (${campaign.startDate} to ${campaign.endDate})`, 'AUTO');
  addField('Primary Objective', campaign.primaryObjective, 'AUTO');
  addField('Objective Justification', formatStudentField(campaign.objectiveJustification), 'STUDENT');
  addField('Business Requirements', formatStudentField(campaign.businessRequirements), 'STUDENT');
  addField('Unit 15 Website Links', formatStudentField(campaign.unit15WebsiteLinks), 'STUDENT');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Measurable Target', 'Target Value', 'Student Rationale']],
    body: campaign.targets.map((t) => [t.label, `${t.targetValue} ${t.unit}`, t.rationale]),
    headStyles: { fillColor: [30, 45, 69], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 2. Audience & Platforms
  addSectionTitle('2. Target Audience, Platforms, Keywords & Risks (B.P3 / B.M2)');
  addField('Audience Demographics', `${campaign.targetAudience.ageRange} | ${campaign.targetAudience.location}`, 'AUTO');
  addField('Interests, Needs & Habits', `${campaign.targetAudience.interests} | Needs: ${campaign.targetAudience.needs} | Online: ${campaign.targetAudience.onlineBehaviour}`, 'AUTO');
  addField('Audience Justification', formatStudentField(campaign.targetAudience.justification), 'STUDENT');
  addField('Keywords & Hashtags', `${campaign.keywords.join(', ')} | ${campaign.hashtags.join(' ')}`, 'AUTO');
  addField('Legal & Ethical Considerations', formatStudentField(campaign.legalEthicalConsiderations), 'STUDENT');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Platform', 'Frequency', 'Student Justification']],
    body: campaign.platforms.map((p) => [SIMULATED_PLATFORMS[p.platform].name, p.postingFrequency, p.reason || STUDENT_PLACEHOLDER]),
    headStyles: { fillColor: [184, 93, 59], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Risk Category', 'Description', 'Mitigation']],
    body: campaign.risks.map((r) => [r.category, r.riskDescription, r.mitigation]),
    headStyles: { fillColor: [30, 45, 69], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 3. Posts & Visual Snapshots
  addSectionTitle('3. Simulated Posts & Visual Snapshots (C.P5)');
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const sim = analyticsByPost[p.id];
    const img = await rasteriseImageToPng(p.mediaUrl, 160, 105);
    ensureSpace(135);
    doc.setDrawColor(230, 220, 210);
    doc.setFillColor(250, 247, 242);
    doc.roundedRect(margin, y, contentWidth, 122, 6, 6, 'FD');

    const textX = img ? margin + 150 : margin + 10;
    const textW = img ? contentWidth - 160 : contentWidth - 20;
    if (img) {
      doc.addImage(img.dataUrl, 'PNG', margin + 8, y + 10, 132, 92);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(
      `Post ${i + 1}: ${SIMULATED_PLATFORMS[p.platform].name} (${POST_FORMAT_LABELS[p.format]}) — ${p.status.toUpperCase()}`,
      textX,
      y + 18,
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const capLines = doc.splitTextToSize(p.caption, textW).slice(0, 3);
    doc.text(capLines, textX, y + 32);
    doc.text(`CTA: ${p.callToAction || '—'}`.slice(0, 90), textX, y + 74);
    doc.text(`Link: ${p.websiteLink || 'None'} | Tags: ${p.hashtags.slice(0, 4).join(' ')}`.slice(0, 95), textX, y + 88);
    if (sim) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(143, 67, 38);
      doc.text(
        `[Simulated] Reach ${sim.estimatedReach} | Views ${sim.estimatedViews} | Likes ${sim.likes} | Clicks ${sim.websiteClicks} | Eng ${sim.engagementRate}%`,
        textX,
        y + 104,
      );
      doc.setTextColor(44, 30, 24);
    }
    y += 132;
  }

  // 4. Simulated Analytics, Peer Feedback, AI Coach & Versions
  addSectionTitle('4. Simulated Analytics, Feedback & Versions (B.P4 / C.P6 / C.P7)');
  addField(
    'SIMULATED LEARNING DATA TOTALS',
    `Published posts: ${publishedPosts.length} | Reach: ${totals.estimatedReach} | Views: ${totals.estimatedViews} | Website Clicks: ${totals.websiteClicks} | Avg Engagement: ${totals.avgEngagementRate}%`,
    'AUTO',
  );
  addField('Student Analytics Explanation', formatStudentField(campaign.analyticsInterpretation), 'STUDENT');
  addField('SEO Practice Score (Learning Estimate — NOT real Google rank)', `${seoEstimate.score}% (${seoEstimate.label})`, 'AUTO');
  addField('Planned SEO Improvements', formatStudentField(campaign.seo.plannedImprovements), 'STUDENT');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['AI Coach Criterion', 'Mode', 'Student Decision & Own Explanation']],
    body: campaign.aiFeedback.length
      ? campaign.aiFeedback.map((f) => [
          `${f.criterionTag} (${f.focusArea})`,
          f.sourceMode === 'gemini' ? 'Gemini' : 'Demo Mode',
          `${f.studentDecision.toUpperCase()}: ${f.studentExplanation || STUDENT_PLACEHOLDER}`,
        ])
      : [['No AI feedback recorded yet', '—', '—']],
    headStyles: { fillColor: [30, 45, 69], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Version Stage', 'Changes Summary', 'Simulated Totals']],
    body: campaign.versions.length
      ? campaign.versions.map((v) => [
          `v${v.versionNumber} ${v.stageLabel}`,
          v.summaryOfChanges,
          `Reach ${v.simulatedTotals.estimatedReach}, Clicks ${v.simulatedTotals.websiteClicks}, Eng ${v.simulatedTotals.avgEngagementRate}%`,
        ])
      : [['No versions saved yet', '—', '—']],
    headStyles: { fillColor: [61, 107, 82], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 5. Criteria Evidence Index
  addSectionTitle('5. Unit 8 Criteria Evidence Index (B.P3 – BC.D3)');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Criterion', 'Requirement', 'Evidence Sources']],
    body: UNIT8_CRITERIA_INDEX.map((c) => [c.code, c.area, c.evidenceSources]),
    headStyles: { fillColor: [30, 45, 69], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 6. Student Reflections
  addSectionTitle('6. Student Reflection & Evaluation (Student-Authored Only)');
  addField('1. Feedback received', formatStudentField(campaign.reflection.feedbackReceived), 'STUDENT');
  addField('2. Changes made', formatStudentField(campaign.reflection.changesMade), 'STUDENT');
  addField('3. What I chose not to change & why', formatStudentField(campaign.reflection.notChangedAndWhy), 'STUDENT');
  addField('4. What worked and what did not', formatStudentField(campaign.reflection.whatWorkedAndNot), 'STUDENT');
  addField('5. Whether targets were met', formatStudentField(campaign.reflection.targetsMetAnalysis), 'STUDENT');
  addField('6. Audience match reflection', formatStudentField(campaign.reflection.audienceMatchAnalysis), 'STUDENT');
  addField('7. Do differently next time', formatStudentField(campaign.reflection.doDifferentlyNextTime), 'STUDENT');
  addField('8. Responsibility, creativity & self-management', formatStudentField(campaign.reflection.responsibilityCreativitySelfMgmt), 'STUDENT');

  doc.save(`CampaignStudio-Unit8-${safeFileSlug(campaign.cafeProfile.cafeName)}.pdf`);
}
