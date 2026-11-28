# Social Media Links Code Snippet

## Location: `src/components/Contact.tsx` (lines 37-44)

```tsx
<div className="links">
  {[
    ["GitHub", "https://github.com/astra-builds"],
    ["LinkedIn", "https://www.linkedin.com/in/kamrul-hasan-ujjal-467b0736a/"],
  ].map(([l, h]) => (
    <a key={l} href={h} className="link-pill" target="_blank" rel="noreferrer">
      {l} <span>↗</span>
    </a>
  ))}
</div>
```

## Link Details

| Platform | URL | Description |
|---|---|---|
| **GitHub** | `https://github.com/astra-builds` | Astra Builds GitHub organization/user profile |
| **LinkedIn** | `https://www.linkedin.com/in/kamrul-hasan-ujjal-467b0736a/` | Kamrul Hasan Ujjal's personal LinkedIn profile |

## Rendered Output

Each link renders as a pill-shaped button with the platform name and a ↗ arrow indicator:

- **GitHub button**: "GitHub ↗"
- **LinkedIn button**: "LinkedIn ↗"

Both open in a new browser tab with `rel="noreferrer"` for security/privacy.

## Modification

To change these links, edit the array in `src/components/Contact.tsx` lines 38-39, updating the URLs while keeping the same structure (platform name as first element, URL as second element).