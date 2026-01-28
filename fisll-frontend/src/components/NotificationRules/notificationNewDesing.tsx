import React, { useMemo, useState } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  IconButton,
  Switch,
  Chip,
  Divider,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Stack,
  Tooltip,
  Button,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import ViewListIcon from "@mui/icons-material/ViewList";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import FilterListIcon from "@mui/icons-material/FilterList";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

interface RuleCondition {
  operator: string;
  value: string;
}

interface NotificationRule {
  active: boolean;
  frequency: string;
  title: string;
  message: string;
  name: string;
  sk: string;
  pk: string;
  type: string;
  conditions: RuleCondition;
}

interface NotificationRulesListProps {
  rules: NotificationRule[];
  onEdit?: (rule: NotificationRule) => void;
  handleAddClick?: () => void;  
}

const NotificationRulesList: React.FC<NotificationRulesListProps> = ({ rules, onEdit, handleAddClick }) => {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState<string>("");
  const [onlyActive, setOnlyActive] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rules.filter((r) => {
      if (onlyActive && !r.active) return false;
      if (!q) return true;
      return (
        (r.title || "").toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.type || "").toLowerCase().includes(q) ||
        (r.message || "").toLowerCase().includes(q)
      );
    });
  }, [rules, query, onlyActive]);

  const handleCopy = (text: string) => {
    if (navigator?.clipboard) navigator.clipboard.writeText(text);
  };

  return (
    <Box sx={{ p: 2 }}>
      <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Grid size={{xs:12, md:6}}>
          <TextField
            fullWidth
            placeholder="Search by title, name, type or message"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            size="small"
            InputProps={{ startAdornment: <FilterListIcon sx={{ mr: 1, ml: 1 }} /> }}
          />
        </Grid>

        <Grid size={{xs:12, md:6}}>
          <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center">
            <Button variant="contained" color="primary" onClick={handleAddClick}>
              <Add />
              <Typography variant="body1">Add Rule</Typography>
            </Button>
            <Chip label={`Results: ${filtered.length}`} />

            <Typography variant="body2">Active only</Typography>
            <Switch checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />

            <ToggleButtonGroup
              value={view}
              exclusive
              size="small"
              onChange={(_, val) => val && setView(val)}
              sx={{ ml: 1 }}
            >
              <ToggleButton value="grid" aria-label="grid view">
                <Tooltip title="Grid view">
                  <ViewModuleIcon />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="list" aria-label="list view">
                <Tooltip title="List view">
                  <ViewListIcon />
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Grid>
      </Grid>

      <Divider sx={{ mb: 2 }} />

      {view === "grid" ? (
        <Grid container spacing={2}>
          {filtered.map((rule) => (
            <Grid size={{xs:12, sm:6, md:4}} key={rule.pk}>
              <Card variant="outlined" sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {rule.title}
                      </Typography>
                      <Typography variant="caption" display="block">
                        {rule.name} • {rule.type}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: "right" }}>
                      <Chip label={rule.frequency} size="small" sx={{ mb: 1 }} />
                      <Box>
                        <Typography variant="body2">{rule.active ? "Active" : "Inactive"}</Typography>
                        <Switch checked={rule.active} disabled />
                      </Box>
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 1 }} />

                  <Typography variant="body2" sx={{ minHeight: 60 }}>
                    {rule.message}
                  </Typography>

                  <Box sx={{ mt: 1 }}>
                    <Typography variant="caption">Conditions</Typography>
                    <Box>
                      <Chip label={`${rule.conditions.operator || "(none)"} ${rule.conditions.value || ""}`} size="small" />
                    </Box>
                  </Box>
                </CardContent>
                <CardActions sx={{ justifyContent: "space-between" }}>
                  <Box>
                    <Typography variant="caption">PK:</Typography>
                    <Typography variant="body2">{rule.pk}</Typography>
                  </Box>

                  <Box>
                    <IconButton size="small" onClick={() => handleCopy(JSON.stringify(rule))}>
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                    {onEdit && (
                      <IconButton size="small" onClick={() => onEdit(rule)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Stack spacing={1}>
          {filtered.map((rule) => (
            <Card key={rule.pk} variant="outlined">
              <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Box sx={{ flex: "0 0 220px" }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {rule.title}
                  </Typography>
                  <Typography variant="caption">{rule.name} • {rule.type}</Typography>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" noWrap>
                    {rule.message}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    <Chip label={rule.frequency} size="small" />
                    <Chip label={`cond: ${rule.conditions.operator || "(none)"} ${rule.conditions.value || ""}`} size="small" />
                  </Stack>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Switch checked={rule.active} disabled />
                  <IconButton size="small" onClick={() => handleCopy(rule.pk)}>
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                  {onEdit && (
                    <IconButton size="small" onClick={() => onEdit(rule)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default NotificationRulesList;