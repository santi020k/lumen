import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

/** Two-line label (title + description) used beside radio buttons. */
export function OptionLabel({ label, description }: { label: string; description: string }) {
  return (
    <Box sx={{ py: 0.5 }}>
      <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
    </Box>
  )
}
