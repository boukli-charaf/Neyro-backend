const fs = require('fs');

const data = JSON.parse(fs.readFileSync('user-data.json', 'utf8'));

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

function formatDuration(ms) {
  if (!ms) return 'N/A';
  return `${ms}ms`;
}

function truncate(str, maxLen = 200) {
  if (!str) return 'N/A';
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen) + '... [truncated]';
}

let markdown = `# Website Scan Data for User: ${data.name} (${data.email})

**User ID:** ${data.id}
**Created:** ${formatDate(data.createdAt)}
**Updated:** ${formatDate(data.updatedAt)}

---

`;

data.websites.forEach((website, wi) => {
  markdown += `# Website ${wi + 1}: ${website.domain}

**Website ID:** ${website.id}
**Normalized URL:** ${website.normalizedUrl}
**Created:** ${formatDate(website.created_at)}
**Updated:** ${formatDate(website.updated_at)}
**Scan Frequency:** ${website.scanFrequency}
**Business Type:** ${website.businessType}
**Primary Profile:** ${website.primaryProfile}
**Markets:** ${website.markets.length > 0 ? website.markets.join(', ') : 'None'}

---

`;

  website.scans.forEach((scan, si) => {
    markdown += `## Scan ${si + 1}: ${scan.id}

**Status:** ${scan.status}
**Started:** ${formatDate(scan.startedAt)}
**Completed:** ${formatDate(scan.completedAt)}
**Created:** ${formatDate(scan.createdAt)}
**Updated:** ${formatDate(scan.updatedAt)}
**Scanner Version:** ${scan.scannerVersion || 'N/A'}
**Rule Version:** ${scan.ruleVersion || 'N/A'}

### Metadata
\`\`\`json
${JSON.stringify(scan.metadata, null, 2)}
\`\`\`

### Progress
\`\`\`json
${JSON.stringify(scan.progress, null, 2)}
\`\`\`

### Events (${scan.events.length})
`;

    if (scan.events.length > 0) {
      scan.events.slice(0, 20).forEach(event => {
        markdown += `- **${event.type}** at ${formatDate(event.occurredAt)} (${event.relativeTimeMs}ms)
  - Source: ${event.source || 'N/A'}, Target: ${event.target || 'N/A'}
  - Metadata: ${truncate(JSON.stringify(event.metadata))}
`;
      });
      if (scan.events.length > 20) {
        markdown += `... and ${scan.events.length - 20} more events\n`;
      }
    } else {
      markdown += 'No events recorded.\n';
    }

    markdown += `
### Trackers (${scan.trackers.length})
`;

    if (scan.trackers.length > 0) {
      scan.trackers.forEach(st => {
        markdown += `- **${st.tracker?.provider} / ${st.tracker?.product}** (${st.tracker?.category || 'N/A'})
  - First Seen: ${formatDate(st.firstSeenAt)}
  - Triggered: ${formatDate(st.triggeredAt)}
  - Request Count: ${st.requestCount}
  - Consent Relation: ${st.consentRelation || 'N/A'}
`;
      });
    } else {
      markdown += 'No trackers recorded.\n';
    }

    markdown += `
### Cookies (${scan.cookies.length})
`;

    if (scan.cookies.length > 0) {
      scan.cookies.forEach(sc => {
        markdown += `- **${sc.cookie?.name}** (${sc.cookie?.domain})
  - Party: ${sc.firstParty ? 'First' : 'Third'}
  - Secure: ${sc.secure}, HttpOnly: ${sc.httpOnly}, SameSite: ${sc.sameSite || 'N/A'}
  - Expires: ${formatDate(sc.expiration)}
  - Consent Relation: ${sc.consentRelation || 'N/A'}
`;
      });
    } else {
      markdown += 'No cookies recorded.\n';
    }

    markdown += `
### Consent Events (${scan.consentEvents.length})
`;

    if (scan.consentEvents.length > 0) {
      scan.consentEvents.forEach(ce => {
        markdown += `- **${ce.eventType}** at ${formatDate(ce.occurredAt)}
  - State: ${ce.state}, Provider: ${ce.provider || 'N/A'}
  - Source: ${ce.source || 'N/A'}
`;
      });
    } else {
      markdown += 'No consent events recorded.\n';
    }

    markdown += `
### Findings (${scan.findings.length})
`;

    if (scan.findings.length > 0) {
      scan.findings.forEach(f => {
        markdown += `- **${f.type}** [${f.severity}] - ${f.title}
  - ${f.description}
  - Profile: ${f.profile || 'N/A'}, Criterion: ${f.criterionId || 'N/A'}
  - Status: ${f.status || 'N/A'}, Needs Legal Validation: ${f.needsLegalValidation}
  - Confidence: ${f.classificationConfidence || 'N/A'}
  - Detected: ${formatDate(f.detectedAt)}
`;
      });
    } else {
      markdown += 'No findings recorded.\n';
    }

    markdown += `
### Scan Summary
`;

    if (scan.summary) {
      markdown += `- **Privacy Score:** ${scan.summary.privacyScore}
- **Grade:** ${scan.summary.grade}
- **Tracker Count:** ${scan.summary.trackerCount}
- **Cookie Count:** ${scan.summary.cookieCount}
- **Finding Count:** ${scan.summary.findingCount}
- **Critical:** ${scan.summary.criticalCount}, **High:** ${scan.summary.highCount}, **Medium:** ${scan.summary.mediumCount}, **Low:** ${scan.summary.lowCount}
- **Consent State:** ${scan.summary.consentState || 'N/A'}
- **Summary:** ${scan.summary.summary || 'N/A'}
- **Score Version:** ${scan.summary.scoreVersion || 'N/A'}
- **Composite Score:** ${scan.summary.compositeScore || 'N/A'}
- **Composite Grade:** ${scan.summary.compositeGrade || 'N/A'}
`;
    } else {
      markdown += 'No summary available.\n';
    }

    markdown += `
### Legal Pages (${scan.legalPages.length})
`;

    if (scan.legalPages.length > 0) {
      scan.legalPages.forEach(lp => {
        markdown += `- **${lp.pageType}** - ${lp.discoveredUrl}
  - Confidence: ${lp.confidence}, Source: ${lp.discoverySource}
  - Title: ${lp.pageTitle || 'N/A'}, HTTP Status: ${lp.httpStatus || 'N/A'}
  - Final URL: ${lp.finalUrl || 'N/A'}
`;
      });
    } else {
      markdown += 'No legal pages discovered.\n';
    }

    markdown += `
### Form Observations (${scan.formObservations.length})
`;

    if (scan.formObservations.length > 0) {
      scan.formObservations.forEach(fo => {
        markdown += `- Form: ${fo.formUrl} (${fo.fieldName}: ${fo.fieldType})
  - Required: ${fo.required}, Has Consent: ${fo.hasConsentMechanism}
  - Label: ${fo.label || 'N/A'}, Placeholder: ${fo.placeholder || 'N/A'}
`;
      });
    } else {
      markdown += 'No form observations.\n';
    }

    markdown += `
### Third Party Observations (${scan.thirdPartyObservations.length})
`;

    if (scan.thirdPartyObservations.length > 0) {
      scan.thirdPartyObservations.slice(0, 20).forEach(tpo => {
        markdown += `- **${tpo.provider}** (${tpo.category}) on ${tpo.pageUrl}
  - Source: ${tpo.sourceUrl}, Domain: ${tpo.requestDomain || 'N/A'}
  - Before Consent: ${tpo.observedBeforeConsent}, After Consent: ${tpo.observedAfterConsent}
  - Consent Relation: ${tpo.consentRelation || 'N/A'}
`;
      });
      if (scan.thirdPartyObservations.length > 20) {
        markdown += `... and ${scan.thirdPartyObservations.length - 20} more observations\n`;
      }
    } else {
      markdown += 'No third party observations.\n';
    }

    markdown += `
### Privacy Claims (${scan.privacyClaims.length})
`;

    if (scan.privacyClaims.length > 0) {
      scan.privacyClaims.forEach(pc => {
        markdown += `- **${pc.topic}** (confidence: ${pc.confidence})
  - Source: ${pc.sourceUrl}
  - Excerpt: ${truncate(pc.textExcerpt, 300)}
  - Method: ${pc.extractionMethod}
`;
      });
    } else {
      markdown += 'No privacy claims.\n';
    }

    markdown += `
### Privacy Consistency Findings (${scan.privacyConsistencyFindings.length})
`;

    if (scan.privacyConsistencyFindings.length > 0) {
      scan.privacyConsistencyFindings.forEach(pcf => {
        markdown += `- **${pcf.title}** [${pcf.severity}] - ${pcf.status}
  - Claim Topic: ${pcf.claimTopic}
  - Runtime Providers: ${pcf.runtimeProviders.join(', ')}
  - Description: ${pcf.description}
  - Recommendation: ${pcf.recommendation || 'N/A'}
`;
      });
    } else {
      markdown += 'No privacy consistency findings.\n';
    }

    markdown += `
### SEO History Snapshots (${scan.seoHistorySnapshots.length})
`;

    if (scan.seoHistorySnapshots.length > 0) {
      scan.seoHistorySnapshots.forEach(shs => {
        markdown += `- Pages: ${shs.pageCount}, Score: ${shs.score}, Grade: ${shs.grade}
  - Captured: ${formatDate(shs.capturedAt)}
`;
      });
    } else {
      markdown += 'No SEO history snapshots.\n';
    }

    markdown += `
### SEO Redirect Records (${scan.seoRedirectRecords.length})
`;

    if (scan.seoRedirectRecords.length > 0) {
      scan.seoRedirectRecords.forEach(srr => {
        markdown += `- ${srr.sourceUrl} -> ${srr.finalUrl || 'N/A'} (Status: ${srr.status})
  - Internal: ${srr.isInternal}, Broken: ${srr.isBroken}
  - Chain: ${srr.redirectChain.join(' -> ')}
`;
      });
    } else {
      markdown += 'No SEO redirect records.\n';
    }

    markdown += `
### Business Signals (${scan.businessSignals.length})
`;

    if (scan.businessSignals.length > 0) {
      scan.businessSignals.forEach(bs => {
        markdown += `- **${bs.type}** [${bs.status}] - ${bs.url || 'N/A'}
  - Detected: ${formatDate(bs.detectedAt)}
`;
      });
    } else {
      markdown += 'No business signals.\n';
    }

    markdown += `
### Scan Snapshot
`;

    if (scan.snapshot) {
      markdown += `\`\`\`json\n${JSON.stringify(scan.snapshot.data, null, 2).substring(0, 5000)}\n\`\`\`\n`;
    } else {
      markdown += 'No snapshot available.\n';
    }

    markdown += `
### Scan Evidence
`;

    if (scan.evidence) {
      markdown += `**Observed:** ${formatDate(scan.evidence.observedAt)}
**Phases Run:** ${scan.evidence.phasesRun.join(', ')}
**Scanner Version:** ${scan.evidence.scannerVersion}
**Resources:** ${Array.isArray(scan.evidence.resources) ? scan.evidence.resources.length : 'N/A'}
**Cookies:** ${Array.isArray(scan.evidence.cookies) ? scan.evidence.cookies.length : 'N/A'}
**Technologies:** ${Array.isArray(scan.evidence.technologies) ? scan.evidence.technologies.length : 'N/A'}
**Banner:** ${JSON.stringify(scan.evidence.banner).substring(0, 200)}
**Forms:** ${Array.isArray(scan.evidence.forms) ? scan.evidence.forms.length : 'N/A'}
**PII Indicators:** ${Array.isArray(scan.evidence.piiIndicators) ? scan.evidence.piiIndicators.length : 'N/A'}
**Policy Contact:** ${JSON.stringify(scan.evidence.policyContact).substring(0, 200)}
`;
    } else {
      markdown += 'No evidence available.\n';
    }

    markdown += `
### Evaluation Result
`;

    if (scan.evaluation) {
      markdown += `**Profile:** ${scan.evaluation.profile}
**Evaluated:** ${formatDate(scan.evaluation.evaluatedAt)}
**Findings:** ${scan.evaluation.findings?.length || 0} findings

`;
      if (scan.evaluation.findings && scan.evaluation.findings.length > 0) {
        scan.evaluation.findings.forEach(ef => {
          markdown += `- **${ef.title}** [${ef.status}] - ${ef.criterionId || 'N/A'}
  - ${ef.description}
  - Recommendation: ${ef.recommendation || 'N/A'}
  - Needs Legal Validation: ${ef.needsLegalValidation}, Confidence: ${ef.classificationConfidence || 'N/A'}
  - Affected Resources: ${ef.affectedResources?.length || 0}
`;
        });
      }
    } else {
      markdown += 'No evaluation available.\n';
    }

    markdown += `
---
`;
  });
});

fs.writeFileSync('website-scans-report.md', markdown);
console.log('Markdown report generated: website-scans-report.md');