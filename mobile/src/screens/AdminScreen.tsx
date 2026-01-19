import React, { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Alert,
} from 'react-native';
import { ParLevelEditor } from '../components/ParLevelEditor';
import {
    useInventory,
    useUpdateInventory,
    useSuppliers,
    useDeleteSupplier,
} from '../hooks/useInventory';
import { InventoryItem, Supplier } from '../services/api';

export function AdminScreen() {
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [showParEditor, setShowParEditor] = useState(false);

    const { data: items, isLoading: itemsLoading } = useInventory();
    const { data: suppliers, isLoading: suppliersLoading } = useSuppliers();
    const updateInventory = useUpdateInventory();
    const deleteSupplier = useDeleteSupplier();

    const handleEditParLevel = (item: InventoryItem) => {
        setSelectedItem(item);
        setShowParEditor(true);
    };

    const handleSaveParLevel = async (parLevel: number) => {
        if (selectedItem) {
            try {
                await updateInventory.mutateAsync({
                    id: selectedItem.id,
                    data: { par_level: parLevel },
                });
            } catch (error) {
                console.error('Failed to update par level:', error);
                Alert.alert('Error', 'Failed to update par level');
            }
        }
    };

    const handleDeleteSupplier = (supplier: Supplier) => {
        Alert.alert(
            'Delete Supplier',
            `Are you sure you want to delete "${supplier.name}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteSupplier.mutateAsync(supplier.id);
                        } catch (error) {
                            console.error('Failed to delete supplier:', error);
                            Alert.alert('Error', 'Failed to delete supplier');
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Admin</Text>
                <Text style={styles.subtitle}>Manage par levels and suppliers</Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Par Levels Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Par Levels</Text>
                    <Text style={styles.sectionSubtitle}>
                        Tap to edit the minimum stock threshold for each item
                    </Text>

                    {itemsLoading ? (
                        <Text style={styles.loadingText}>Loading items...</Text>
                    ) : (
                        <View style={styles.parLevelList}>
                            {items?.map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={styles.parLevelItem}
                                    onPress={() => handleEditParLevel(item)}
                                >
                                    <View style={styles.parLevelInfo}>
                                        <Text style={styles.parLevelName}>{item.item_name}</Text>
                                        <Text style={styles.parLevelCategory}>{item.category}</Text>
                                    </View>
                                    <View style={styles.parLevelValue}>
                                        <Text style={styles.parLevelNumber}>
                                            {item.par_level !== null ? item.par_level : '—'}
                                        </Text>
                                        <Text style={styles.parLevelUnit}>{item.unit}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Suppliers Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                        <View>
                            <Text style={styles.sectionTitle}>Suppliers</Text>
                            <Text style={styles.sectionSubtitle}>
                                Manage your vendor contacts
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.addButton}>
                            <Text style={styles.addButtonText}>+ Add</Text>
                        </TouchableOpacity>
                    </View>

                    {suppliersLoading ? (
                        <Text style={styles.loadingText}>Loading suppliers...</Text>
                    ) : suppliers && suppliers.length > 0 ? (
                        <View style={styles.supplierList}>
                            {suppliers.map((supplier) => (
                                <View key={supplier.id} style={styles.supplierItem}>
                                    <View style={styles.supplierInfo}>
                                        <Text style={styles.supplierName}>{supplier.name}</Text>
                                        {supplier.contact_email && (
                                            <Text style={styles.supplierContact}>
                                                {supplier.contact_email}
                                            </Text>
                                        )}
                                        {supplier.notes && (
                                            <Text style={styles.supplierNotes}>{supplier.notes}</Text>
                                        )}
                                    </View>
                                    <View style={styles.supplierActions}>
                                        <TouchableOpacity style={styles.actionButton}>
                                            <Text style={styles.actionButtonText}>Edit</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.actionButton, styles.deleteButton]}
                                            onPress={() => handleDeleteSupplier(supplier)}
                                        >
                                            <Text style={styles.deleteButtonText}>Delete</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.emptyText}>No suppliers added yet</Text>
                    )}
                </View>

                {/* App Info */}
                <View style={styles.appInfo}>
                    <Text style={styles.appName}>Sleeks Inventory AI</Text>
                    <Text style={styles.appVersion}>Version 1.0.0-beta</Text>
                </View>
            </ScrollView>

            {/* Par Level Editor Modal */}
            {selectedItem && (
                <ParLevelEditor
                    item={selectedItem}
                    visible={showParEditor}
                    onClose={() => {
                        setShowParEditor(false);
                        setSelectedItem(null);
                    }}
                    onSave={handleSaveParLevel}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
    },
    title: {
        color: '#F9FAFB',
        fontSize: 28,
        fontWeight: '700',
    },
    subtitle: {
        color: '#9CA3AF',
        fontSize: 13,
        marginTop: 2,
    },
    scrollContent: {
        paddingBottom: 100,
    },
    section: {
        marginBottom: 32,
        paddingHorizontal: 16,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    sectionTitle: {
        color: '#F9FAFB',
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 4,
    },
    sectionSubtitle: {
        color: '#6B7280',
        fontSize: 13,
        marginBottom: 16,
    },
    addButton: {
        backgroundColor: '#6366F1',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
    },
    addButtonText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
    },
    parLevelList: {
        gap: 8,
    },
    parLevelItem: {
        backgroundColor: '#1F2937',
        borderRadius: 10,
        padding: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    parLevelInfo: {
        flex: 1,
    },
    parLevelName: {
        color: '#F9FAFB',
        fontSize: 15,
        fontWeight: '500',
    },
    parLevelCategory: {
        color: '#6B7280',
        fontSize: 12,
        marginTop: 2,
    },
    parLevelValue: {
        alignItems: 'flex-end',
    },
    parLevelNumber: {
        color: '#6366F1',
        fontSize: 18,
        fontWeight: '700',
    },
    parLevelUnit: {
        color: '#9CA3AF',
        fontSize: 11,
        marginTop: 2,
    },
    supplierList: {
        gap: 10,
    },
    supplierItem: {
        backgroundColor: '#1F2937',
        borderRadius: 10,
        padding: 14,
    },
    supplierInfo: {
        marginBottom: 12,
    },
    supplierName: {
        color: '#F9FAFB',
        fontSize: 15,
        fontWeight: '600',
    },
    supplierContact: {
        color: '#9CA3AF',
        fontSize: 13,
        marginTop: 4,
    },
    supplierNotes: {
        color: '#6B7280',
        fontSize: 12,
        marginTop: 4,
        fontStyle: 'italic',
    },
    supplierActions: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        backgroundColor: '#374151',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 6,
    },
    actionButtonText: {
        color: '#D1D5DB',
        fontSize: 13,
        fontWeight: '500',
    },
    deleteButton: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    deleteButtonText: {
        color: '#EF4444',
        fontSize: 13,
        fontWeight: '500',
    },
    loadingText: {
        color: '#6B7280',
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 24,
    },
    emptyText: {
        color: '#6B7280',
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 24,
    },
    appInfo: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    appName: {
        color: '#6B7280',
        fontSize: 14,
        fontWeight: '500',
    },
    appVersion: {
        color: '#4B5563',
        fontSize: 12,
        marginTop: 4,
    },
});
