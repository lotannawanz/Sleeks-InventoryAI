import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { InventoryItem } from '../services/api';

interface CounterItemProps {
    item: InventoryItem;
    onIncrement: () => void;
    onDecrement: () => void;
    isLoading?: boolean;
}

export function CounterItem({
    item,
    onIncrement,
    onDecrement,
    isLoading,
}: CounterItemProps) {
    // Determine status color based on alert_status
    const getStatusColor = () => {
        switch (item.alert_status) {
            case 'critical':
                return '#EF4444'; // Red
            case 'urgent':
                return '#F59E0B'; // Yellow/Amber
            case 'low':
                return '#F97316'; // Orange
            default:
                return '#10B981'; // Green
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.infoSection}>
                <View style={styles.headerRow}>
                    <Text style={styles.itemName}>{item.item_name}</Text>
                    <View
                        style={[styles.statusDot, { backgroundColor: getStatusColor() }]}
                    />
                </View>
                <Text style={styles.category}>{item.category}</Text>
                {item.par_level !== null && (
                    <Text style={styles.parLevel}>
                        Par: {item.par_level} {item.unit}
                    </Text>
                )}
            </View>

            <View style={styles.counterSection}>
                <TouchableOpacity
                    style={[styles.button, styles.decrementButton]}
                    onPress={onDecrement}
                    disabled={isLoading || item.current_stock <= 0}
                >
                    <Text style={styles.buttonText}>−</Text>
                </TouchableOpacity>

                <View style={styles.stockDisplay}>
                    {isLoading ? (
                        <ActivityIndicator size="small" color="#6366F1" />
                    ) : (
                        <>
                            <Text style={styles.stockValue}>{item.current_stock}</Text>
                            <Text style={styles.stockUnit}>{item.unit}</Text>
                        </>
                    )}
                </View>

                <TouchableOpacity
                    style={[styles.button, styles.incrementButton]}
                    onPress={onIncrement}
                    disabled={isLoading}
                >
                    <Text style={styles.buttonText}>+</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#1F2937',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: 16,
        marginVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    infoSection: {
        flex: 1,
        marginRight: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    itemName: {
        color: '#F9FAFB',
        fontSize: 16,
        fontWeight: '600',
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    category: {
        color: '#9CA3AF',
        fontSize: 12,
        marginTop: 2,
    },
    parLevel: {
        color: '#6B7280',
        fontSize: 11,
        marginTop: 4,
    },
    counterSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    button: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    decrementButton: {
        backgroundColor: '#374151',
    },
    incrementButton: {
        backgroundColor: '#6366F1',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: '600',
    },
    stockDisplay: {
        alignItems: 'center',
        minWidth: 50,
    },
    stockValue: {
        color: '#F9FAFB',
        fontSize: 22,
        fontWeight: '700',
    },
    stockUnit: {
        color: '#9CA3AF',
        fontSize: 10,
        marginTop: 2,
    },
});
