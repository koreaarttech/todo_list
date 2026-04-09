import React, { useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { 
  auth, 
  db, 
  signInWithGoogle, 
  logout, 
  handleFirestoreError, 
  OperationType 
} from './firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { LogIn, LogOut, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  userId: string;
  createdAt: Timestamp;
}

export default function App() {
  const [user, loading, error] = useAuthState(auth);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    if (!user) {
      setTodos([]);
      setIsInitialLoad(false);
      return;
    }

    const q = query(
      collection(db, 'todos'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const todoData: Todo[] = [];
      snapshot.forEach((doc) => {
        todoData.push({ id: doc.id, ...doc.data() } as Todo);
      });
      setTodos(todoData);
      setIsInitialLoad(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'todos');
    });

    return () => unsubscribe();
  }, [user]);

  const addTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim() || !user) return;

    try {
      await addDoc(collection(db, 'todos'), {
        text: newTodo.trim(),
        completed: false,
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewTodo('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'todos');
    }
  };

  const toggleTodo = async (id: string, completed: boolean) => {
    try {
      await updateDoc(doc(db, 'todos', id), {
        completed: !completed,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `todos/${id}`);
    }
  };

  const deleteTodo = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'todos', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `todos/${id}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Card className="w-full max-w-md border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Authentication Error</CardTitle>
            <CardDescription>{error.message}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-2xl mx-auto">
        {!user ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="text-center p-8 shadow-xl border-none bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-8 h-8 text-primary" />
                </div>
                <CardTitle className="text-3xl font-bold tracking-tight">Firebase Todo List</CardTitle>
                <CardDescription className="text-lg">
                  학생들을 위한 Firebase 강의용 Todo 앱입니다.
                  <br />
                  구글로 로그인하여 시작하세요.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={signInWithGoogle} 
                  size="lg" 
                  className="w-full sm:w-auto px-8 gap-2 text-lg h-12"
                >
                  <LogIn className="w-5 h-5" />
                  Google로 로그인하기
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-3">
                {user.photoURL && (
                  <img 
                    src={user.photoURL} 
                    alt={user.displayName || 'User'} 
                    className="w-10 h-10 rounded-full border-2 border-primary/20"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <p className="font-semibold text-slate-900">{user.displayName}님</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={logout} className="text-slate-500 hover:text-destructive gap-2">
                <LogOut className="w-4 h-4" />
                로그아웃
              </Button>
            </div>

            <Card className="shadow-lg border-none overflow-hidden rounded-2xl">
              <CardHeader className="bg-primary text-primary-foreground pb-8">
                <CardTitle className="text-2xl font-bold">나의 할 일</CardTitle>
                <CardDescription className="text-primary-foreground/80">
                  {todos.length}개의 작업이 있습니다.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 -mt-6 bg-white rounded-t-3xl">
                <form onSubmit={addTodo} className="flex gap-2 mb-8">
                  <Input
                    placeholder="새로운 할 일을 입력하세요..."
                    value={newTodo}
                    onChange={(e) => setNewTodo(e.target.value)}
                    className="flex-1 h-12 rounded-xl border-slate-200 focus:ring-primary"
                  />
                  <Button type="submit" size="icon" className="h-12 w-12 rounded-xl shrink-0">
                    <Plus className="w-6 h-6" />
                  </Button>
                </form>

                <div className="space-y-3">
                  <AnimatePresence mode="popLayout">
                    {todos.map((todo) => (
                      <motion.div
                        key={todo.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                          todo.completed 
                            ? 'bg-slate-50 border-slate-100 opacity-60' 
                            : 'bg-white border-slate-200 shadow-sm hover:border-primary/30'
                        }`}
                      >
                        <button 
                          onClick={() => toggleTodo(todo.id, todo.completed)}
                          className="shrink-0 text-primary hover:scale-110 transition-transform"
                        >
                          {todo.completed ? (
                            <CheckCircle2 className="w-6 h-6" />
                          ) : (
                            <Circle className="w-6 h-6" />
                          )}
                        </button>
                        <span className={`flex-1 text-slate-700 ${todo.completed ? 'line-through' : ''}`}>
                          {todo.text}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteTodo(todo.id)}
                          className="text-slate-400 hover:text-destructive hover:bg-destructive/10 rounded-lg"
                        >
                          <Trash2 className="w-5 h-5" />
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {!isInitialLoad && todos.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                      <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Plus className="w-8 h-8" />
                      </div>
                      <p>할 일이 없습니다. 새로운 할 일을 추가해보세요!</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
