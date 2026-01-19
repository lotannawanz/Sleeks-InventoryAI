import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Modal,
} from 'react-native';
import { InventoryItem } from '../services/api';

interface ParLevelEditorProps {
    item: InventoryItem;
    visible: boolean;
    onClose: () => void;
    onSave: (parLevel: number) => void;
}

export function ParLevelEditor({
    item,
    visible,
    onClose,
    onSave,
}: ParLevelEditorProps) {
    const [value, setValue] = useState(
        item.par_level !== null ? item.par_level.toString() : ''
    );

    const handleSave = () => {
        const numValue = parseFloat(value);
        if (!isNaN(numValue) && numValue >= 0) {
            onSave(numValue);
            onClose();
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <Text style={styles.title}>Edit Par Level</Text>
                    <Text style={styles.subtitle}>{item.item_name}</Text>

                    <View style={styles.inputContainer}>
                        <TextInput
                            style={styles.input}
                            value={value}
                            onChangeText={setValue}
                            keyboardType="numeric"
                            placeholder="Enter par level"
                            placeholderTextColor="#6B7280"
                            autoFocus
                        />
                        <Text style={styles.unit}>{item.unit}</Text>
                    </View>

                    <View style={styles.currentInfo}>
                        <Text style={styles.currentLabel}>Current Stock:</Text>
                        <Text style={styles.currentValue}>
                            {item.current_stock} {item.unit}
                        </Text>
                    </View>

                    <View style={styles.buttons}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, styles.saveButton]}
                            onPress={handleSave}
                        >
                            <Text style={styles.saveButtonText}>Save</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        backgroundColor: '#1F2937',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 360,
    },
    title: {
        color: '#F9FAFB',
        fontSize: 20,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 4,
    },
    subtitle: {
        color: '#9CA3AF',
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 24,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#374151',
        borderRadius: 10,
        paddingHorizontal: 16,
        marginBottom: 16,
    },
    input: {
        flex: 1,
        color: '#F9FAFB',
        fontSize: 18,
        paddingVertical: 14,
    },
    unit: {
        color: '#9CA3AF',
        fontSize: 14,
        marginLeft: 8,
    },
    currentInfo: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        gap: 8,
    },
    currentLabel: {
        color: '#6B7280',
        fontSize: 13,
    },
    currentValue: {
        color: '#E5E7EB',
        fontSize: 13,
        fontWeight: '500',
    },
    buttons: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#374151',
    },
    cancelButtonText: {
        color: '#D1D5DB',
        fontSize: 15,
        fontWeight: '600',
    },
    saveButton: {
        backgroundColor: '#6366F1',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
});
