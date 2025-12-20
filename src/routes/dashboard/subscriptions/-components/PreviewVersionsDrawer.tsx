import {
  Anchor,
  Badge,
  Box,
  Drawer,
  Loader,
  ScrollArea,
  Stack,
  Text,
  Timeline,
  Title,
} from '@mantine/core';
import { IconTag } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { JSONFeedItem } from '~/anyfeed';

export type PreviewVersionsData = {
  title: string;
  description?: string;
  items: Array<JSONFeedItem>;
};

export function PreviewVersionsDrawer({
  opened,
  onClose,
  title = 'Version Preview',
  isLoading,
  data,
  error,
}: {
  opened: boolean;
  onClose: () => void;
  title?: string;
  isLoading: boolean;
  data?: PreviewVersionsData;
  error?: Error | null;
}) {
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={title}
      position="right"
      size="lg"
      padding="md"
    >
      <PreviewContent isLoading={isLoading} data={data} error={error} />
    </Drawer>
  );
}

function PreviewContent({
  isLoading,
  data,
  error,
}: {
  isLoading: boolean;
  data?: PreviewVersionsData;
  error?: Error | null;
}) {
  if (isLoading) {
    return (
      <Stack align="center" py="xl">
        <Loader size="lg" />
        <Text c="dimmed">Loading version information...</Text>
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack align="center" py="xl">
        <Text c="red" fw={500}>
          Failed to load preview
        </Text>
        <Text c="dimmed" size="sm">
          {error.message}
        </Text>
      </Stack>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <Stack align="center" py="xl">
        <Text c="dimmed">No versions found</Text>
      </Stack>
    );
  }

  return (
    <ScrollArea h="calc(100vh - 120px)">
      <Stack gap="md">
        {data.title && (
          <Box>
            <Title order={4}>{data.title}</Title>
            {data.description && (
              <Text size="sm" c="dimmed" mt={4}>
                {data.description}
              </Text>
            )}
          </Box>
        )}

        <Timeline active={-1} bulletSize={24} lineWidth={2}>
          {data.items.map((item, index) => (
            <Timeline.Item
              key={item.id || index}
              bullet={<IconTag size={12} />}
              title={
                <GroupTitle
                  itemTitle={item.title || item.id}
                  isLatest={index === 0}
                />
              }
            >
              {item.date_published && (
                <Text size="xs" c="dimmed" mt={4}>
                  {dayjs(item.date_published).format('YYYY-MM-DD HH:mm')}
                </Text>
              )}
              {item.summary && (
                <Text size="sm" mt={4} c="dimmed" lineClamp={3}>
                  {item.summary}
                </Text>
              )}
              {item.content_text && (
                <ScrollArea.Autosize
                  mah="calc(1.5em * 10 + 16px)"
                  mt={8}
                  p="xs"
                  style={{
                    backgroundColor: 'var(--mantine-color-gray-light)',
                    borderRadius: 'var(--mantine-radius-sm)',
                    border: '1px solid var(--mantine-color-default-border)',
                  }}
                >
                  <Text
                    size="xs"
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'var(--mantine-font-family-monospace)',
                      lineHeight: 1.5,
                    }}
                  >
                    {item.content_text}
                  </Text>
                </ScrollArea.Autosize>
              )}
              {item.url && (
                <Anchor
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                  mt={4}
                >
                  View details →
                </Anchor>
              )}
            </Timeline.Item>
          ))}
        </Timeline>
      </Stack>
    </ScrollArea>
  );
}

function GroupTitle({
  itemTitle,
  isLatest,
}: {
  itemTitle: string | undefined;
  isLatest: boolean;
}) {
  return (
    <Box style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Text fw={500}>{itemTitle}</Text>
      {isLatest && (
        <Badge size="xs" color="green">
          Latest
        </Badge>
      )}
    </Box>
  );
}
