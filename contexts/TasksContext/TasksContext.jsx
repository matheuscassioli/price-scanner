import { createContext, useEffect, useRef, useState } from 'react';
import { showCustomToast } from '../../helpers/helpers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';

// Id unico por item. O antigo tasks.length + 1 repetia id depois de deletar
// um item do meio, e o filtro do deleteTask apagava os dois de uma vez.
const gerarTaskId = () => String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);

// Reatribui ids de listas antigas ja salvas no AsyncStorage: mantem a primeira
// ocorrencia de cada id e troca as repetidas por um id novo.
const normalizarIds = (lista) => !Array.isArray(lista) ? [] : lista.map((item, i) => (item?.taskId === undefined || lista.findIndex((outro) => outro?.taskId === item.taskId) !== i ? { ...item, taskId: gerarTaskId() } : item));


export const TasksContext = createContext();

export function TasksProvider({ children }) {

    const [tasks, setTasks] = useState([])
    const [newTask, setNewTask] = useState('')
    const [newTaskValue, setNewTaskValue] = useState('')
    const [editableItem, setEditableItem] = useState('')
    const [valueWithCifra, setValueWithCifra] = useState('')

    const addTaskInputRef = useRef(null)
    const flatListRef = useRef(null)

    useEffect(() => {
        const getTasksInAsyncStorage = async () => {
            try {
                const jsonValue = await AsyncStorage.getItem('@tasks')
                if (jsonValue) {
                    setTasks(normalizarIds(JSON.parse(jsonValue)))
                }
            } catch (e) {
                console.error(e)
            }
        }
        getTasksInAsyncStorage()
    }, [])

    useEffect(() => {
        const setTaskInAsyncStorage = async () => {
            try {
                const jsonValue = JSON.stringify(tasks)
                await AsyncStorage.setItem('@tasks', jsonValue)
            } catch (e) {
                console.error(e)
            }
        }
        setTaskInAsyncStorage()
    }, [tasks])

    const atualizeTasks = (task, taskValue) => {
        const newTask = {
            taskId: gerarTaskId(),
            taskContent: task,
            value: taskValue
        }

        setTasks(prevTasks => [...prevTasks, newTask]);
        setNewTask('')
        setEditableItem('')
        setValueWithCifra('')
        setNewTaskValue('')
        addTaskInputRef.current?.focus()
    }

    const deleteTask = (taskId) => {
        const newTasks = tasks.filter(key => key.taskId !== taskId)
        setTasks(newTasks)
        playDeleteSound();
    }

    const atualizeAddTaskValue = (text) => {
        setNewTask(text)
    }

    async function playDeleteSound() {
        const { sound } = await Audio.Sound.createAsync(
            require('../../assets/deletesound.mp3')
        );
        await sound.playAsync();

        sound.setOnPlaybackStatusUpdate(status => {
            if (status.didJustFinish) {
                sound.unloadAsync();
            }
        });
    }

    const addTask = () => {
        if (newTask.trim() == '') {
            return showCustomToast('O campos não podem ser vazios.', 'error')
        }
        if (newTask.trim() == '') {
            return showCustomToast('O campo tarefa é obrigatório.', 'error')
        }
        if (newTaskValue == '') {
            return showCustomToast('O campo valor é obrigatório.', 'error')
        }
        atualizeTasks(newTask, newTaskValue)
    }

    const defineEditableTask = (taskId) => {
        setEditableItem(taskId)
    }

    const saveUpdateTask = (taskId, taskNewValue) => {
        const updateTasks = tasks;
        Object.keys(updateTasks).map(key => {
            if (updateTasks[key].taskId == taskId) {
                updateTasks[key].taskContent = taskNewValue
            }
        })
        setTasks(updateTasks)
        defineEditableTask('')
    }

    const sumTasksValues = tasks.reduce((acc, item) => {
        const valueStr = String(item?.value);
        const val = Number(valueStr.replace(',', '.'));
        if (isNaN(val)) return acc;
        return acc + val;
    }, 0);

    return (
        <TasksContext.Provider
            value={{
                tasks,
                atualizeTasks,
                newTask,
                setNewTask,
                atualizeAddTaskValue,
                addTask,
                flatListRef,
                addTaskInputRef,
                deleteTask,
                editableItem,
                defineEditableTask,
                saveUpdateTask,
                newTaskValue,
                setNewTaskValue,
                valueWithCifra,
                setValueWithCifra,
                sumTasksValues
            }}>
            {children}
        </TasksContext.Provider>
    );
}
