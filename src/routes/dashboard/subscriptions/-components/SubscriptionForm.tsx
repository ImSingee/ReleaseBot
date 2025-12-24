import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  UnstyledButton,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import {
  IconAlertTriangle,
  IconCheck,
  IconEye,
  IconSparkles,
} from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import {
  DEFAULT_FORM_VALUES,
  SOURCE_TYPES,
  
  buildSubscriptionPayload
} from '../-constants';
import { usePreviewSubscriptionByConfig } from '../-hooks';
import classes from '../new.module.css';
import { PreviewVersionsDrawer } from './PreviewVersionsDrawer';
import type {SubscriptionFormValues} from '../-constants';
import type { Subscription } from '~/db/schema';

export type SubscriptionFormMode = 'create' | 'edit';

export interface SubscriptionFormProps {
  mode: SubscriptionFormMode;
  initialData?: Subscription;
  onSubmit: (data: {
    name: string | null;
    source: string;
    sourceConfig: Record<string, unknown>;
    enabled: boolean;
  }) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel?: string;
}

/**
 * Extract form values from an existing subscription
 */
function getInitialValuesFromSubscription(subscription: Subscription): {
  selectedType: string;
  values: SubscriptionFormValues;
} {
  const config = subscription.sourceConfig;
  const values: SubscriptionFormValues = {
    ...DEFAULT_FORM_VALUES,
    name: subscription.name || '',
    enabled: subscription.enabled,
  };

  switch (config.type) {
    case 'github-release':
      values.owner = config.params.owner;
      values.repo = config.params.repo;
      values.ignorePreRelease = config.params.ignorePreRelease || false;
      break;
    case 'github-tag':
    case 'github-commit':
      values.owner = config.params.owner;
      values.repo = config.params.repo;
      break;
    case 'dockerhub-image-tag':
    case 'ghcr-image-tag':
      values.owner = config.params.owner;
      values.image = config.params.image;
      values.arch = config.params.arch || '';
      break;
    case 'npm-version':
      values.org = config.params.org || '';
      values.package = config.params.package;
      break;
    case 'cargo-version':
      values.crate = config.params.crate;
      break;
    case 'advanced':
      values.jsonConfig = JSON.stringify(config.body, null, 2);
      break;
  }

  return { selectedType: config.type, values };
}

export function SubscriptionForm({
  mode,
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
  submitLabel,
}: SubscriptionFormProps) {
  const isEditMode = mode === 'edit';

  // Initialize state based on mode
  const initialState = initialData
    ? getInitialValuesFromSubscription(initialData)
    : { selectedType: null as string | null, values: DEFAULT_FORM_VALUES };

  const [selectedType, setSelectedType] = useState<string | null>(
    initialState.selectedType,
  );

  // Store initial values for change detection in edit mode
  const [initialFormValues] = useState(initialState.values);
  const [initialSelectedType] = useState(initialState.selectedType);

  const previewMutation = usePreviewSubscriptionByConfig();
  const [previewOpened, { open: openPreview, close: closePreview }] =
    useDisclosure(false);

  const form = useForm<SubscriptionFormValues>({
    initialValues: initialState.values,
    validate: {
      name: (value) => {
        if (selectedType === 'advanced' && !value.trim()) {
          return 'Display name is required for advanced subscriptions';
        }
        return null;
      },
      owner: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('owner') && !value.trim()) {
          return 'Owner is required';
        }
        return null;
      },
      repo: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('repo') && !value.trim()) {
          return 'Repository is required';
        }
        return null;
      },
      image: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('image') && !value.trim()) {
          return 'Image name is required';
        }
        return null;
      },
      package: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('package') && !value.trim()) {
          return 'Package name is required';
        }
        return null;
      },
      crate: (value) => {
        const source = SOURCE_TYPES.find((t) => t.value === selectedType);
        if (source?.fields.includes('crate') && !value.trim()) {
          return 'Crate name is required';
        }
        return null;
      },
      jsonConfig: (value) => {
        if (selectedType === 'advanced') {
          if (!value.trim()) {
            return 'JSON configuration is required';
          }
          try {
            JSON.parse(value);
            return null;
          } catch {
            return 'Invalid JSON format';
          }
        }
        return null;
      },
    },
  });

  // Reset form when initialData changes (for edit mode)
  useEffect(() => {
    if (initialData) {
      const { selectedType: type, values } =
        getInitialValuesFromSubscription(initialData);
      setSelectedType(type);
      form.setValues(values);
    }
  }, [initialData?.id]);

  const selectedSource = SOURCE_TYPES.find((t) => t.value === selectedType);

  // Check if any field has changed (for edit mode)
  const hasChanges = (() => {
    if (!isEditMode) return true; // Always allow submit in create mode

    // Check if source type changed
    if (selectedType !== initialSelectedType) {
      return true;
    }

    // Check form values
    const keysToCheck: Array<keyof SubscriptionFormValues> = [
      'name',
      'owner',
      'repo',
      'image',
      'org',
      'package',
      'crate',
      'jsonConfig',
      'ignorePreRelease',
      'arch',
      'enabled',
    ];

    for (const key of keysToCheck) {
      if (form.values[key] !== initialFormValues[key]) {
        return true;
      }
    }

    return false;
  })();

  const handlePreview = () => {
    if (!selectedType) return;

    const validation = form.validate();
    if (validation.hasErrors) return;

    const payload = buildSubscriptionPayload(selectedType, form.values);
    if (!payload) return;

    previewMutation.reset();
    openPreview();
    previewMutation.mutate(payload);
  };

  const handleSubmit = async (values: SubscriptionFormValues) => {
    if (!selectedType) return;

    try {
      const payload = buildSubscriptionPayload(selectedType, values);
      if (!payload) return;

      await onSubmit({
        name: values.name.trim() || null,
        source: payload.source,
        sourceConfig: payload.sourceConfig,
        enabled: values.enabled,
      });
    } catch (error) {
      console.error('Failed to submit subscription:', error);
    }
  };

  return (
    <>
      {/* Step 1: Select Source Type */}
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Text fw={600}>1. Select Source Type</Text>
          <Box className={classes.sourceGrid}>
            {SOURCE_TYPES.map((source) => {
              const isSelected = selectedType === source.value;
              const isDisabled = source.comingSoon === true;
              return (
                <UnstyledButton
                  key={source.value}
                  onClick={() => !isDisabled && setSelectedType(source.value)}
                  className={classes.sourceOption}
                  data-selected={isSelected || undefined}
                  data-disabled={isDisabled || undefined}
                >
                  <Group gap="sm">
                    <ThemeIcon
                      size={40}
                      radius="md"
                      variant={isSelected ? 'filled' : 'light'}
                      color={source.color}
                      style={{ opacity: isDisabled ? 0.5 : 1 }}
                    >
                      <source.icon size={20} />
                    </ThemeIcon>
                    <Text
                      fw={500}
                      size="sm"
                      style={{ opacity: isDisabled ? 0.5 : 1 }}
                    >
                      {source.label}
                    </Text>
                  </Group>
                  {source.comingSoon && (
                    <Badge
                      size="xs"
                      variant="light"
                      color="gray"
                      className={classes.comingSoon}
                    >
                      Coming Soon
                    </Badge>
                  )}
                  {isSelected && (
                    <ThemeIcon
                      size={20}
                      radius="xl"
                      color="green"
                      variant="filled"
                      className={classes.checkIcon}
                    >
                      <IconCheck size={12} />
                    </ThemeIcon>
                  )}
                </UnstyledButton>
              );
            })}
          </Box>
        </Stack>
      </Card>

      {/* Step 2: Configure Subscription */}
      {selectedType && selectedSource && (
        <Card withBorder radius="md" p="lg">
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="md">
              <Box>
                <Text fw={600}>2. Configure Subscription</Text>
                <Text size="sm" c="dimmed">
                  {selectedSource.description}
                </Text>
              </Box>

              {/* Warning for Advanced source type */}
              {selectedType === 'advanced' && (
                <Alert
                  variant="light"
                  color="yellow"
                  title="The documentation for this feature has not been written yet.
                  Please do not use this feature unless you know what you are
                  doing (e.g., support asked you to use it)."
                  icon={<IconAlertTriangle size={18} />}
                  className={classes.advancedWarning}
                />
              )}

              {/* Quick Fill - for source types with quickFill config */}
              {selectedSource.quickFill && (
                <Paper p="md" radius="md" className={classes.quickFillCard}>
                  <div className={classes.quickFillHeader}>
                    <IconSparkles size={16} className={classes.quickFillIcon} />
                    <span className={classes.quickFillTitle}>Quick Fill</span>
                  </div>
                  <TextInput
                    description={selectedSource.quickFill.description}
                    placeholder={selectedSource.quickFill.placeholder}
                    onChange={(event) => {
                      const url = event.currentTarget.value;
                      const parsed = selectedSource.quickFill?.parseUrl(url);
                      if (parsed) {
                        Object.entries(parsed).forEach(([field, value]) => {
                          form.setFieldValue(field, value);
                        });
                      }
                    }}
                  />
                </Paper>
              )}

              {/* Owner field - for GitHub and container registries */}
              {selectedSource.fields.includes('owner') && (
                <TextInput
                  label="Owner"
                  placeholder={
                    selectedType.startsWith('github')
                      ? 'GitHub username or organization (e.g., facebook)'
                      : selectedType === 'dockerhub-image-tag'
                        ? 'Image owner (use _ or library for official images)'
                        : 'Owner name'
                  }
                  required
                  {...form.getInputProps('owner')}
                />
              )}

              {/* Repo field - for GitHub sources */}
              {selectedSource.fields.includes('repo') && (
                <TextInput
                  label="Repository"
                  placeholder="Repository name (e.g., react)"
                  required
                  {...form.getInputProps('repo')}
                />
              )}

              {/* Image field - for container registries */}
              {selectedSource.fields.includes('image') && (
                <TextInput
                  label="Image Name"
                  placeholder="Container image name (e.g., nginx)"
                  required
                  {...form.getInputProps('image')}
                />
              )}

              {/* Org field - for npm (optional) */}
              {selectedSource.fields.includes('org') && (
                <TextInput
                  label="Organization / Scope (optional)"
                  placeholder="NPM scope with @ (e.g., @babel)"
                  {...form.getInputProps('org')}
                />
              )}

              {/* Package field - for npm */}
              {selectedSource.fields.includes('package') && (
                <TextInput
                  label="Package Name"
                  placeholder="NPM package name (e.g., core for @babel/core)"
                  required
                  {...form.getInputProps('package')}
                />
              )}

              {/* Crate field - for Cargo */}
              {selectedSource.fields.includes('crate') && (
                <TextInput
                  label="Crate Name"
                  placeholder="Rust crate name (e.g., serde)"
                  required
                  {...form.getInputProps('crate')}
                />
              )}

              {/* JSON Config field - for Advanced */}
              {selectedSource.fields.includes('jsonConfig') && (
                <Textarea
                  label="JSON Configuration"
                  description="Raw anyfeed Dynamic API request body"
                  placeholder={`{
  "source": {
    "type": "module",
    "id": "github-release",
    "params": { "owner": "facebook", "repo": "react" }
  }
}`}
                  rows={10}
                  resize="vertical"
                  required
                  {...form.getInputProps('jsonConfig')}
                />
              )}

              {/* Display Name - required for advanced, optional for others */}
              <TextInput
                label={
                  selectedType === 'advanced'
                    ? 'Display Name'
                    : 'Display Name (optional)'
                }
                placeholder="Custom name for this subscription"
                required={selectedType === 'advanced'}
                {...form.getInputProps('name')}
              />

              {/* ignorePreRelease option - for GitHub releases */}
              {selectedSource.fields.includes('ignorePreRelease') && (
                <Select
                  label="Pre-release Filter"
                  data={[
                    { value: 'false', label: 'Include pre-releases' },
                    {
                      value: 'true',
                      label: 'Ignore pre-releases (stable only)',
                    },
                  ]}
                  value={String(form.values.ignorePreRelease)}
                  onChange={(value) => {
                    form.setFieldValue('ignorePreRelease', value === 'true');
                  }}
                />
              )}

              {/* Architecture option - for container registries */}
              {selectedSource.fields.includes('arch') && (
                <Select
                  label="Architecture Filter (optional)"
                  placeholder="All architectures"
                  clearable
                  data={[
                    { value: 'amd64', label: 'AMD64 only' },
                    { value: 'arm64', label: 'ARM64 only' },
                  ]}
                  value={form.values.arch || null}
                  onChange={(value) => {
                    form.setFieldValue('arch', value || '');
                  }}
                />
              )}

              {/* Enabled switch - only show in edit mode */}
              {isEditMode && (
                <Switch
                  label="Enabled"
                  description="When disabled, this subscription won't be checked for updates"
                  checked={form.values.enabled}
                  onChange={(event) =>
                    form.setFieldValue('enabled', event.currentTarget.checked)
                  }
                />
              )}

              <Group justify="space-between" mt="md">
                <Button
                  type="button"
                  variant="light"
                  color="blue"
                  leftSection={<IconEye size={16} />}
                  onClick={handlePreview}
                  loading={previewMutation.isPending}
                >
                  Preview Versions
                </Button>
                <Group>
                  <Button variant="default" onClick={onCancel}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gradient"
                    gradient={{ from: 'violet', to: 'indigo' }}
                    loading={isSubmitting}
                    disabled={!hasChanges}
                  >
                    {submitLabel ||
                      (isEditMode ? 'Save Changes' : 'Create Subscription')}
                  </Button>
                </Group>
              </Group>
            </Stack>
          </form>
        </Card>
      )}

      <PreviewVersionsDrawer
        opened={previewOpened}
        onClose={closePreview}
        isLoading={previewMutation.isPending}
        data={previewMutation.data}
        error={previewMutation.error}
      />
    </>
  );
}
