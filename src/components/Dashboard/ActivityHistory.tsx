import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { History, ArrowUp, ArrowDown, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LoyaltyEvent } from '@/types';

interface ActivityHistoryProps {
  activities: LoyaltyEvent[];
}

const ActivityHistory: React.FC<ActivityHistoryProps> = ({ activities }) => {
  const getEventIcon = (type: LoyaltyEvent['type']) => {
    switch (type) {
      case 'EARN':
        return <ArrowUp size={16} color="#10b981" />;
      case 'REDEEM':
        return <ArrowDown size={16} color="#ef4444" />;
      default:
        return <RefreshCw size={16} color="#6b7280" />;
    }
  };

  const getEventColor = (type: LoyaltyEvent['type']) => {
    switch (type) {
      case 'EARN':
        return 'success';
      case 'REDEEM':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
      <CardContent sx={{ p: 4 }}>
        <Box display="flex" alignItems="center" mb={3}>
          <History size={32} color="#6b7280" />
          <Typography variant="h5" component="h2" sx={{ ml: 2, fontWeight: 'bold' }}>
            Recent Activity
          </Typography>
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Points</TableCell>
                <TableCell>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <AnimatePresence>
                {activities.slice(0, 10).map((activity, index) => (
                  <motion.tr
                    key={activity.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        {getEventIcon(activity.type)}
                        <Chip
                          label={activity.type}
                          color={getEventColor(activity.type)}
                          size="small"
                          sx={{ ml: 1 }}
                        />
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {activity.description}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        color={activity.type === 'EARN' ? 'success.main' : 'error.main'}
                        fontWeight="bold"
                      >
                        {activity.type === 'EARN' ? '+' : '-'}{activity.points}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(activity.created_at)}
                      </Typography>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
              
              {activities.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No activity history found
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
};

export default ActivityHistory;