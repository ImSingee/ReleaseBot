import { ActionIcon, Alert, Group, Text, Tooltip } from '@mantine/core';
import { IconInfoCircle, IconQuestionMark } from '@tabler/icons-react';

export function AccountExpirationAlert() {
  return (
    <Alert
      variant="light"
      color="blue"
      icon={<IconInfoCircle size={20} />}
      radius="md"
    >
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" c="blue">
          You should log in at least every 30 days to keep your account active
        </Text>
        <Tooltip
          label="Free users need to log in to the dashboard every 30 days to keep their account active. (Although we don't currently enforce this limit, we may suspend inactive accounts in the future if resources become tight.)"
          withArrow
          multiline
          w={300}
        >
          <ActionIcon variant="subtle" color="blue" size="sm">
            <IconQuestionMark size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
    </Alert>
  );
}
