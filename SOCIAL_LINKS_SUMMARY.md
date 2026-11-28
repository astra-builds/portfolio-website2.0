# Social Media Links in Codebase

## Summary

The LinkedIn and GitHub social media links are defined in a single file:

### File: `src/components/Contact.tsx`

**Lines 38-39** contain the social media link definitions:

```tsx
{[
  ["GitHub", "https://github.com/astra-builds"],
  ["LinkedIn", "https://www.linkedin.com/in/kamrul-hasan-ujjal-467b0736a/"],
].map(([l, h]) => (
  <a key={l} href={h} className="link-pill" target="_blank" rel="noreferrer">
    {l} <span>↗</span>
  </a>
))}
```

**Details:**
- **GitHub URL:** `https://github.com/astra-builds` (linked to the "astra-builds" GitHub organization/user)
- **LinkedIn URL:** `https://www.linkedin.com/in/kamrul-hasan-ujjal-467b0736a/` (linked to Kamrul Hasan Ujjal's LinkedIn profile)
- These links are rendered as clickable "link-pill" buttons in the Contact section of the portfolio
- The links open in a new tab (`target="_blank"`) with `rel="noreferrer"`

## Other Files Checked

- **`package.json`**: Only contains dependency information, no social media URLs
- **`package-lock.json`**: Contains numerous GitHub URLs for npm packages/sponsors, but these are dependency-related, not portfolio social links
- **`index.html`**: Basic HTML entry point, no social links
- **`src/App.tsx`**: Main app component, imports Contact component but does not define social links
- **No other JSON, YAML, or configuration files** contain these social media URLs

The links are hardcoded in the Contact component's JSX and are the only occurrences of LinkedIn/GitHub social links in the source code (excluding node_modules and package-lock.json which contain unrelated GitHub references).