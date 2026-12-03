import { Text, View, StyleSheet, TextInput, TouchableOpacity, FlatList, Alert, ScrollView } from "react-native";
import { useEffect, useState, useCallback } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { addExpense, getFilteredExpenses, updateExpense, getFilteredTotal, deleteExpense} from '../db/database';

const CATEGORIES = ['Food','Transport','Bills','Other'];
const FILTER_OPTIONS = ['All', ...CATEGORIES];

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};

export default function ExpenseTrackerScreen() {

  const db = useSQLiteContext();
  // List & summary state
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [total, setTotal] = useState(0);
  // Form state
  const [editingId,setEditingId] = useState<number|null>(null);
  const [title,setTitle] = useState('');
  const [amount,setAmount] = useState('');
  const [category,setCategory] = useState('Food');
  //Filtering & Search state
  const [selectedFilter,setSelectedFilter] = useState('All');
  const [searchQuery,setSearchQuery] = useState('');

  // Load filtered data from SQLite
  const loadData = useCallback(async()=>{
    try{
      const data = await getFilteredExpenses(db,selectedFilter,searchQuery);
      const sum = await getFilteredTotal(db,selectedFilter,searchQuery);
      setExpenses(data);
      setTotal(sum);
    }catch(error){
      console.log("Error loading expenses :",error);
      Alert.alert("Error", "Unable to load expenses.")
    }
  },[db,selectedFilter,searchQuery]);

  // Reload whenever filter or search changes
  useEffect(()=>{
    loadData();
  },[loadData]);

  // Reset form back to "Add" mode
  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  // Handle Add or Update
  const handleSave = async() => {
    const parsedAmount = parseFloat(amount);
    if(!title.trim()||isNaN(parsedAmount)||parsedAmount <= 0){
      Alert.alert('Invalid Input','Please enter a valid title and amount.');
      return;
    }
    try{
      if(editingId !== null){
        await updateExpense(db, editingId, title.trim(), parsedAmount, category);
      }else{
        await addExpense(db,title.trim(),parsedAmount,category);
      }
      resetForm();
      await loadData();
    }catch(error){
      console.log("Error saving expense:",error);
      Alert.alert("Error","Unable to save expense.")
    }
  };

  // populate form when tapping a card to edit
  const handleStartEdit = (item: Expense) => {
      setEditingId(item.id);
      setTitle(item.title);
      setAmount(item.amount.toString());
      setCategory(item.category);
  };

  // Handle Delete
  const handleDelete = (id: number) => {
    Alert.alert(
      "Delete Expense",
      "Are you sure you want to delete this expense?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteExpense(db, id);

              if (editingId === id) {
                resetForm();
              }

              await loadData();
            } catch (error) {
              console.log("Error deleting expense:", error);
              Alert.alert("Error", "Unable to delete expense.");
            }
          },
        },
      ]
    );
  };
  
  return (
    <View style={styles.container}>
      {/* Total Summary Card*/}
      <View style = {styles.summaryCard}>
        <Text style = {styles.summaryLabel}>
          {selectedFilter === 'All'? 'Total Spent' : '${selectedFilter} Total'}
        </Text>
        <Text style = {styles.summaryAmount}>Rs. {total.toFixed(2)}</Text>
      </View>
      {/* Add/Edit Form*/}
      <View style = {styles.form}>
        <Text style = {styles.formTitle}>
          {editingId !== null? 'Edit Expense' : 'New Expense'}
        </Text>
        <TextInput
        style = {styles.input}
        placeholder = "Expense title(Lunch)"
        value = {title}
        onChangeText = {setTitle} 
        />
        <TextInput
        style = {styles.input}
        placeholder = "Amount(450)"
        keyboardType = "numeric"
        value = {amount}
        onChangeText = {setAmount} 
        />

        {/*Form Category Selector*/}
        <View style = {styles.categoryRow}>
          {CATEGORIES.map((cat) =>(
            <TouchableOpacity
            key = {cat}
            style = {[styles.chip,category === cat && styles.chipActive]}
            onPress = {() => setCategory(cat)}>
              <Text
              style = {[
                styles.chipText,
                category == cat && styles.chipTextActive
              ]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {/*Form Button*/}
        <View style = {styles.formButtonRow}>
          <TouchableOpacity
          style ={[
            styles.addButton,
            editingId !== null && styles.updateButton
          ]}
          onPress = {handleSave} >
            <Text style = {styles.addButtonText}>
              {editingId! == null ? 'Update Expense': '+ Add Expense'}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity style = {styles.cancelButton} onPress = {resetForm}>
              <Text style = {styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar*/}
      <TextInput 
      style = {styles.searchInput}
      placeholder = "Search expenses by title ..."
      value = {searchQuery}
      onChangeText = {setSearchQuery}
      />

      {/*Category Filter Bar*/}
      <View style = {styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator = {false}>
          {FILTER_OPTIONS.map((filter) =>(
            <TouchableOpacity
            key = {filter}
            style = {[
              styles.filterChip,
              selectedFilter === filter && styles.filterChipActive,
            ]}
            onPress = {() => setSelectedFilter(filter)} >
              <Text 
              style = {[
                styles.filterChipText,
                selectedFilter === filter && styles.filterChipTextActive,
              ]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/*Expense List*/}
      <FlatList
      style = {styles.expenseList}
      data = {expenses}
      keyExtractor = {(item) => item.id.toString()}
      ListEmptyComponent = {
        <Text style = {styles.emptyText}>No matching expenses found.</Text>
      }
      renderItem = {({item}) => (
        <TouchableOpacity
        style = {[
          styles.card,
          editingId === item.id && styles.cardEditing,
        ]}
        onPress = {() => handleStartEdit(item)}
        activeOpacity = {0.7}>
          <View>
            <Text style = {styles.cardTitle}>{item.title}</Text>
            <Text style = {styles.cardMeta}>
              {item.category} | {item.date}
            </Text>
          </View>
          <View style = {styles.cardRight}>
            <Text style = {styles.cardAmount}>
              Rs. {item.amount.toFixed(2)}
            </Text>
            <TouchableOpacity 
            onPress = {() => handleDelete(item.id)}>
              <Text style ={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      )} />
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F5F9",
    padding: 12,
    paddingTop: 35,
  },

  summaryCard: {
    backgroundColor: "#202B40",
    padding: 16,
    borderRadius: 10,
    marginBottom: 15,
  },

  summaryLabel: {
    color: "#B8C2D5",
    fontSize: 12,
    marginBottom: 5,
  },

  summaryAmount: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  form: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },

  formTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#202B40",
    marginBottom: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: "#2652a8",
    borderRadius: 7,
    padding: 10,
    fontSize: 13,
    marginBottom: 8,
    backgroundColor: "#0f0101",
  },

  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginVertical: 8,
    gap: 6,
  },

  chip: {
    backgroundColor: "#E9EDF3",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  chipActive: {
    backgroundColor: "#2864E8",
  },

  chipText: {
    fontSize: 11,
    color: "#46536A",
  },

  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  formButtonRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 5,
  },

  addButton: {
    flex: 1,
    backgroundColor: "#2864E8",
    padding: 12,
    borderRadius: 7,
    alignItems: "center",
  },

  updateButton: {
    backgroundColor: "#07966F",
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  cancelButton: {
    backgroundColor: "#E5E7EB",
    padding: 12,
    borderRadius: 7,
    alignItems: "center",
  },

  cancelButtonText: {
    color: "#333333",
    fontSize: 13,
  },

  searchInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E1E4EA",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    fontSize: 13,
  },

  filterContainer: {
    marginBottom: 10,
  },

  filterChip: {
    backgroundColor: "#E5E9F0",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 7,
  },

  filterChipActive: {
    backgroundColor: "#202B40",
  },

  filterChipText: {
    color: "#4B5563",
    fontSize: 11,
  },

  filterChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  expenseList: {
    flex: 1,
  },

  emptyText: {
    textAlign: "center",
    color: "#888888",
    marginTop: 25,
    fontSize: 13,
  },

  card: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 9,
    marginBottom: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8EAF0",
  },

  cardEditing: {
    borderColor: "#07966F",
    backgroundColor: "#E9F8F2",
  },

  cardLeft: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#202B40",
    marginBottom: 5,
  },

  cardMeta: {
    fontSize: 10,
    color: "#8992A2",
  },

  cardRight: {
    alignItems: "flex-end",
    marginLeft: 8,
  },

  cardAmount: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#202B40",
    marginBottom: 5,
  },

  deleteText: {
    color: "#E05252",
    fontSize: 11,
  },
});
