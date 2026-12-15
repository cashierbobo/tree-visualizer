/* =============================================================
 * tree.js —— 這是「你」要寫的檔案：樹狀結構的核心演算法
 *
 * 跟畫面之間的約定只有三條：
 *   1. 節點要有 value、left、right 三個屬性（沒有子節點就是 null）
 *   2. MyTree 要有 root 屬性，和下面這些方法（用不到的方法整個刪掉，對應按鈕會自動消失）
 *   3. 演算法跑到「值得讓人看」的時刻，就呼叫
 *        rec.record(this.root, "這一步在做什麼", { 標示 });
 *      畫面上就多一個步驟，可以按「下一步」一步一步看
 *
 * rec.record 的第三個參數（都可省略；「節點」可以放節點物件，也可以直接放數值）：
 *   current:  目前處理中的節點                     → 橘色
 *   visited:  [已拜訪的節點們]                      → 藍色
 *   done:     完成 / 找到的節點                     → 綠色
 *   warn:     有問題的節點（例如失衡）              → 紅色
 *   path:     [n1, n2, n3]  相鄰兩個節點之間的邊高亮
 *   edges:    [[父, 子], ...] 指定要高亮的邊
 *   pointers: { cur: 某節點, parent: 某節點 }  在節點上方顯示指標名稱
 *
 * 用法長這樣（只示範語法，不是任何演算法）：
 *   rec.record(this.root, `比較 ${value} 和 ${cur.value}`, {
 *     current: cur,
 *     visited: visitedList,
 *     pointers: { cur: cur },
 *   });
 *
 * 提醒：rec.record 會把「當下」的樹複製一份存起來，
 *       所以之後你再修改樹，之前存的步驟畫面不會跟著變。
 * ============================================================= */

class TreeNode {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
    // 需要的話可以加自己的欄位，例如 AVL 的 this.height = 1;
  }
}

class MyTree {
  constructor() {
    this.root = null;
  }

/* ============================== 插入 ============================== */
  insert(value) {
    rec.record(this.root, `準備插入 ${value}`);
    var node = new TreeNode(value);

    /* ------------------------------ 空樹時（插入） ------------------------------ */
    if (this.root === null) {
      this.root = node;

      rec.record(this.root, `樹是空的，${value} 成為根`, {
        done: node,
        pointers: { 新節點: node },
      });

      return;
    }

    /* ------------------------------ 走訪節點 + 接上去（插入） ------------------------------ */
    var visited = [];
    var curr = this.root;
    while (true) {

      /* ------------------------------ 比較(輸出文字)（插入） ------------------------------ */
      rec.record(this.root, `比較 ${value} 和 ${curr.value}`, {
        current: curr,
        visited: visited,
        visitedPath: [...visited, curr],
        pointers: { curr: curr },
      });

      /* ------------------------------ 一樣（插入） ------------------------------ */
      if (value === curr.value) {
        rec.record(this.root, `${value} 已經在樹裡了，不重複插入`, { warn: curr, visited: visited });
        return;
      }

      /* ------------------------------ 向左走（插入） ------------------------------ */
      else if (value <= curr.value) {
        /* ------------------------------ 接上節點（插入） ------------------------------ */
        if (curr.left === null) {
          curr.left = node;
          rec.record(this.root, `${curr.value} 的左邊是空的，把 ${value} 接上去`, {
            current: curr,
            done: node,
            visited: visited,
            path: [curr, node],
            visitedPath: [...visited, curr],
            pointers: { curr: curr, 新節點: node },
          });
          return;

        /* ------------------------------ 向下走（插入） ------------------------------ */
        } else {
          rec.record(this.root, `${value} < ${curr.value}，往左走`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.left],
          });

          visited.push(curr);

          curr = curr.left;
        }
      }

      /* ------------------------------ 向右走（插入） ------------------------------ */
      else {
        /* ------------------------------ 接上節點（插入） ------------------------------ */
        if (curr.right === null) {
          curr.right = node;
          rec.record(this.root, `${curr.value} 的右邊是空的，把 ${value} 接上去`, {
            current: curr,
            done: node,
            visited: visited,
            path: [curr, node],
            visitedPath: [...visited, curr],
            pointers: { curr: curr, 新節點: node },
          });
          return;

        /* ------------------------------ 向下走（插入） ------------------------------ */
        } else {
          rec.record(this.root, `${value} > ${curr.value}，往右走`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.right],
          });

          visited.push(curr);

          curr = curr.right;
        }
      }
    }
  }

/* ============================== 刪除 ============================== */
  remove(value) {
    rec.record(this.root, `準備刪除 ${value}`);

    var visited = [];
    var curr = this.root;
    var upper = null, lower = null;
    var parent = null, child = null; // 父節點, 子節點

    if (this.root === null) {
      rec.record(this.root, `這棵樹是空的，無法刪除 ${value}`)
      return;
    }

    while (curr !== null) {
      /* ------------------------------ 一樣（刪除） ------------------------------ */
      if (value === curr.value) {
        rec.record(this.root, `找到 ${value}！正在進行刪除`, {
          current: curr, 
          visited: visited,
          visitedPath: [...visited, curr],
        });
        /* ------------------------------ 2 child（刪除） ------------------------------ */
        if ((curr.left !== null) && (curr.right !== null)) {

          rec.record(this.root, `${value} 擁有兩個子節點`, {});

          /* ------------------------------ 沒有父節點（刪除） ------------------------------ */
          if (curr === this.root) {
            rec.record(this.root, `${value} 沒有父節點，從左邊拿最大的節點`, {});

            child = curr.left;
            rec.record(this.root, `${child.value} 先拿逝世`, {
              pointers: {curr: this.root, child: child},
            });
            
            var left = null, right = null; // 左右邊
            /* ------------------------------ 發現子節點右邊有節點 ------------------------------ */
            if (child.right !== null) {
              
              var previous = null; // 記錄子節點的上一個節點
              
              while (child.right !== null) {
                rec.record(this.root, `發現子節點右邊有節點`, {
                  pointers: {'!': child.right},
                })

                previous = child;
                child = child.right;
                rec.record(this.root, `子節點移過去`, {
                  pointers: {root: this.root, 子節點的上一個節點: previous, child: child},
                });
              }
              rec.record(this.root, `子節點右邊沒有節點`, {
                  pointers: {root: this.root, 子節點的上一個節點: previous, child: child},
                });
              
              previous.right = null;
              rec.record(this.root, `將子節點斷開連接，不然會變成迴圈`, {
                pointers: {root: this.root, 子節點的上一個節點: previous, child: child},
              })

              if (child.left !== null) {
                previous.right = child.left
                rec.record(this.root, `發現子節點左邊還有子節點，接回去`, {
                  pointers: {root: this.root, 子節點的上一個節點: previous, child左邊的子節點: child.left},
                })
              }

              child.left = null; // 可視化要用的
              child.right = null; // 可視化要用的

              left = curr.left; // 方便接回去
              right = curr.right; // 方便接回去
            }

            else {
              left = child.left; // 方便接回去
              child.left = null;
              right = curr.right; // 方便接回去
            }

            this.root = child;
            rec.record(this.root, `將根節點變成子節點`, {
              pointers: {root: this.root},
            })

            this.root.left = left
            this.root.right = right
            rec.record(this.root, `將根節點左邊右邊接回去`, {
              pointers: {root: this.root, left: curr.left, right: curr.right},
            })
          }
          /* ------------------------------ 有父節點（刪除） ------------------------------ */
          else {

            parent = visited.at(-1);
            child = curr.left;

            rec.record(this.root, `${value} 有父節點，從左邊拿節點接上去`, {
              pointers: {parent: parent, child: child},
            });

            if (parent.left === curr) parent.left = child;
            else parent.right = child;

            while (child.right !== null) {
              rec.record(this.root, `發現子節點右邊有節點`, {
                pointers: {'!': child.right},
              })
              child = child.right;
              
              rec.record(this.root, `子節點移過去`, {
                pointers: {child: child},
              });
            }
            
            child.right = curr.right; // 一定比較大
              rec.record(this.root, `記得把 ${value} 的右節點接回去`, {
                pointers: {右節點: curr.right},
              });
          }
        }



        /* ------------------------------ 0 or 1 child（刪除） ------------------------------ */
        else {
          /* ------------------------------ 沒有父節點（刪除） ------------------------------ */
          if (curr === this.root) {
            rec.record(this.root, `${value} 沒有父節點`, {});

            if (curr.left !== null) {
              child = curr.left;
              rec.record(this.root, `${value} 擁有一個子節點，刪除根節點後，將子節點直接接上來變成根節點`, {
                pointers: {root: this.root, child: child},
              });
              this.root = child;
            } 
            else if (curr.right !== null) {
              child = curr.right;
              rec.record(this.root, `${value} 擁有一個子節點，刪除根節點後，將子節點直接接上來變成根節點`, {
                pointers: {root: this.root, child: child},
              });
              this.root = child;
            } 
            else {
              rec.record(this.root, `${value} 沒有子節點，直接刪除根節點，變成空樹`, {
                pointers: {root: this.root},
              });
              this.root = null;
            }
          }
          /* ------------------------------ 有父節點（刪除） ------------------------------ */
          else {
            parent = visited.at(-1); // 父節點

            if (curr.left !== null) {
              child = curr.left;

              rec.record(this.root, `${value} 擁有一個子節點，刪除節點後，將子節點直接接上來`, {
                pointers: {parent: parent, child: child},
              });
              
              if (child.value < parent.value) parent.left = child;
              else parent.right = child;
            } 

            else if (curr.right !== null) {
              child = curr.right;

              rec.record(this.root, `${value} 擁有一個子節點，刪除節點後，將子節點直接接上來`, {
                pointers: {parent: parent, child: child},
              });
              if (child.value < parent.value) parent.left = child;
              else parent.right = child;
            } 

            else {
              rec.record(this.root, `${value} 沒有子節點，直接刪除節點`, {
                pointers: {parent: parent},
              });
              if (parent.left == curr) {
                parent.left = null;
                rec.record(this.root, `${value} 在父節點左邊，直接刪除節點`, {
                  pointers: {parent: parent},
                });
              }
              else {
                parent.right = null;
                rec.record(this.root, `${value} 在父節點右邊，直接刪除節點`, {
                  pointers: {parent: parent},
                });
              }
            }
          }
        }
        return;
      }
      /* ------------------------------ 向左走（刪除） ------------------------------ */
      else if (value <= curr.value) {
        upper = curr.value;

        if (lower === null) {
          rec.record(this.root, `${value} < ${curr.value}，往左找，${value} 一定小於 ${upper}`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.left],
            pointers: { curr: curr },
          });
        }
        else {
          rec.record(this.root, `${value} < ${curr.value}，往左找，${value} 一定在 (${lower}, ${upper}) 之間`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.left],
            pointers: { curr: curr },
          });
        }

        visited.push(curr);

        curr = curr.left;
      }
      /* ------------------------------ 向右走（刪除） ------------------------------ */
      else {
        lower = curr.value;

        if (upper === null) {
          rec.record(this.root, `${value} > ${curr.value}，往右找，${value} 一定大於 ${lower}`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.right],
            pointers: { curr: curr },
          });
        }
        else {
          rec.record(this.root, `${value} > ${curr.value}，往右找，${value} 一定在 (${lower}, ${upper}) 之間`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.right],
            pointers: { curr: curr },
          });
        }

        visited.push(curr);

        curr = curr.right;
      }
    }
    /* ------------------------------ 找不到（刪除） ------------------------------ */
    rec.record(this.root, `找不到 ${value}，無法刪除`, {
      visited: visited,
      visitedPath: visited,
    });
  }

/* ============================== 搜尋 ============================== */
  search(value) {
    rec.record(this.root, `準備搜尋 ${value}`);

    var visited = [];
    var curr = this.root;
    var count = 0;
    var upper = null, lower = null;

    if (this.root === null) {
      rec.record(this.root, `這棵樹是空的，找不到 ${value}`)
      return;
    }

    while (curr !== null) {
      count += 1;
      /* ------------------------------ 一樣（搜尋） ------------------------------ */
      if (value === curr.value) {
        rec.record(this.root, `找到 ${value}！共比較 ${count} 次`, {
          done: curr, 
          visited: visited,
          visitedPath: [...visited, curr],
        });
        return;
      }
      /* ------------------------------ 向左走（搜尋） ------------------------------ */
      else if (value <= curr.value) {
        upper = curr.value;

        if (lower === null) {
          rec.record(this.root, `${value} < ${curr.value}，往左找，${value} 一定小於 ${upper}`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.left],
            pointers: { curr: curr },
          });
        }
        else {
          rec.record(this.root, `${value} < ${curr.value}，往左找，${value} 一定在 (${lower}, ${upper}) 之間`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.left],
            pointers: { curr: curr },
          });
        }

        visited.push(curr);

        curr = curr.left;
      }
      /* ------------------------------ 向右走（搜尋） ------------------------------ */
      else {
        lower = curr.value;

        if (upper === null) {
          rec.record(this.root, `${value} > ${curr.value}，往右找，${value} 一定大於 ${lower}`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.right],
            pointers: { curr: curr },
          });
        }
        else {
          rec.record(this.root, `${value} > ${curr.value}，往右找，${value} 一定在 (${lower}, ${upper}) 之間`, {
            current: curr, 
            visited: visited,
            visitedPath: [...visited, curr],
            path: [curr, curr.right],
            pointers: { curr: curr },
          });
        }

        visited.push(curr);

        curr = curr.right;
      }
    }
    /* ------------------------------ 找不到（搜尋） ------------------------------ */
    rec.record(this.root, `找不到 ${value}，共比較 ${count} 次`, {
      visited: visited,
      visitedPath: visited,
    });
  }

/* ============================== 走訪（前序） ============================== */
  preorder() {
    rec.record(this.root, `準備進行前序排列`);

    var out = [];                     // 收集拜訪順序

    // （空樹的處理）
    if (this.root === null) {
      rec.record(this.root, `這棵樹是空的`)
      return;
    }

    this.preorderRec(this.root, out);    // 從根開始遞迴
    // 顯示完整順序
    rec.record(this.root, `前序走訪完成：${out.join(', ')}`, { visited: out });
  }

  /* ------------------------------ 遞迴（前序） ------------------------------ */
  preorderRec(node, out) {
    // 你的遞迴：終止條件、中間、左、右
    if (node == null) {
      return;
    }

    /* ------------------------------ 中間 (先輸出)（前序） ------------------------------ */
    out.push(node.value);
    rec.record(this.root, `到達 ${node.value}，前序先輸出自己：輸出 ${node.value}，目前順序：${out.join(', ')}`, {
      done: node,      // 正在拜訪&輸出的節點：綠色
      visited: out,       // 已經輸出的節點：藍色
      pointers: {curr: node},
    });

    /* ------------------------------ 先向左子樹走（前序） ------------------------------ */
    const msg_left = (node.left === null)
      ? `${node.value} 沒有左子樹，接著看右子樹`
      : `${node.value} 已經輸出，接著走左子樹 ${node.left.value}`;

    rec.record(this.root, msg_left, {
      current: node,
      visited: out,
      path: [node, node.left],     // 有左子節點時，亮出要走的那條邊
      pointers: {curr: node},
    });
    this.preorderRec(node.left, out);

    /* ------------------------------ 再向右子樹走（前序） ------------------------------ */
    const msg_right = (node.right === null)
      ? `${node.value} 沒有右子樹，這一層處理完了，回到上一層`
      : `${node.value} 的左子樹處理完了，接著走右子樹 ${node.right.value}`;

    rec.record(this.root, msg_right, {
      current: node,
      visited: out,
      path: [node, node.right],     // 有右子節點時，亮出要走的那條邊
      pointers: { curr: node },
    });
    this.preorderRec(node.right, out);

    if (node.right !== null) {
      rec.record(this.root, `回到 ${node.value}：右子樹也處理完了，${node.value} 這一層完成，回到上一層`, {
        current: node,
        visited: out,
        pointers: { curr: node },
      });
    }
  }
  


/* ============================== 走訪（中序） ============================== */
  inorder() {
    rec.record(this.root, `準備進行中序排列`);

    var out = [];                     // 收集拜訪順序

    // （空樹的處理）
    if (this.root === null) {
      rec.record(this.root, `這棵樹是空的`)
      return;
    }

    this.inorderRec(this.root, out);    // 從根開始遞迴
    // 顯示完整順序
    rec.record(this.root, `中序走訪完成：${out.join(', ')}`, { visited: out });
  }

  /* ------------------------------ 遞迴（中序） ------------------------------ */
  inorderRec(node, out) {
    // 你的遞迴：終止條件、左、自己、右
    if (node == null) {
      return;
    }

    /* ------------------------------ 先向左子樹走 （中序）------------------------------ */
    const msg_left = (node.left === null)
      ? `到達 ${node.value}，沒有左子樹，可以直接輸出 ${node.value}`
      : `到達 ${node.value}，中序要先處理左子樹，先走 ${node.left.value}，等一下再回來輸出 ${node.value}`;

    rec.record(this.root, msg_left, {
      current: node,
      visited: out,
      path: [node, node.left],     // 有左子節點時，亮出要走的那條邊
      pointers: {curr: node},
    });
    this.inorderRec(node.left, out);
  
    /* ------------------------------ 中間 (輸出)（中序） ------------------------------ */
    out.push(node.value);
    rec.record(this.root, `輸出 ${node.value}，目前順序：${out.join(', ')}`, {
      done: node,      // 正在拜訪&輸出的節點：綠色
      visited: out,       // 已經輸出的節點：藍色
      pointers: {curr: node},
    });

    /* ------------------------------ 再向右子樹走（中序）------------------------------ */
    const msg_right = (node.right === null)
      ? `${node.value} 沒有右子樹，這一層處理完了，回到上一層`
      : `${node.value} 已經輸出，接著走右子樹 ${node.right.value}`;

    rec.record(this.root, msg_right, {
      current: node,
      visited: out,
      path: [node, node.right],     // 有右子節點時，亮出要走的那條邊
      pointers: { curr: node },
    });
    this.inorderRec(node.right, out);

    if (node.right !== null) {
      rec.record(this.root, `回到 ${node.value}：右子樹也處理完了，${node.value} 這一層完成，回到上一層`, {
        current: node,
        visited: out,
        pointers: { curr: node },
      });
    }
  }



/* ============================== 走訪（後序） ============================== */
  postorder() {
    rec.record(this.root, `準備進行後序排列`);

    var out = [];                     // 收集拜訪順序

    // （空樹的處理）
    if (this.root === null) {
      rec.record(this.root, `這棵樹是空的`)
      return;
    }

    this.postorderRec(this.root, out);    // 從根開始遞迴
    // 顯示完整順序
    rec.record(this.root, `後序走訪完成：${out.join(', ')}`, { visited: out });
  }

  /* ------------------------------ 遞迴（後序） ------------------------------ */
  postorderRec(node, out) {
    // 你的遞迴：終止條件、左、右、中間
    if (node == null) {
      return;
    }

    /* ------------------------------ 先向左子樹走（後序） ------------------------------ */
    const msg_left = (node.left === null)
      ? `到達 ${node.value}，沒有左子樹，接著看右子樹`
      : `到達 ${node.value}，後序要等左右子樹都處理完才輸出，先走左子樹 ${node.left.value}`;

    rec.record(this.root, msg_left, {
      current: node,
      visited: out,
      path: [node, node.left],     // 有左子節點時，亮出要走的那條邊
      pointers: {curr: node},
    });
    this.postorderRec(node.left, out);

    /* ------------------------------ 再向右子樹走（後序） ------------------------------ */
    const msg_right = (node.right === null)
      ? `${node.value} 沒有右子樹，左右子樹都處理完了`
      : `${node.value} 的左子樹處理完了，接著走右子樹 ${node.right.value}`;

    rec.record(this.root, msg_right, {
      current: node,
      visited: out,
      path: [node, node.right],     // 有右子節點時，亮出要走的那條邊
      pointers: { curr: node },
    });
    this.postorderRec(node.right, out);

    if (node.right !== null) {
      rec.record(this.root, `回到 ${node.value}：右子樹也處理完了`, {
        current: node,
        visited: out,
        pointers: { curr: node },
      });
    }

    /* ------------------------------ 中間 (最後輸出)（後序） ------------------------------ */
    out.push(node.value);
    rec.record(this.root, `${node.value} 的左右子樹都處理完了，輸出 ${node.value}，回到上一層。目前順序：${out.join(', ')}`, {
      done: node,      // 正在拜訪&輸出的節點：綠色
      visited: out,       // 已經輸出的節點：藍色
      pointers: {curr: node},
    });
  }
  


/* ============================== 走訪（層序） ============================== */
  levelorder() {
    // TODO
    rec.record(this.root, 'levelorder() 還沒實作');
  }

}

/* （選用）想在每個節點下方顯示額外資訊，例如 AVL 的高度與平衡因子，
 *  就把下面這個函式的註解拿掉，回傳你想顯示的文字：
 *
 * function describeNode(node) {
 *   return `h=${node.height}`;
 * }
 */

// test: 50 30 70 20 40 60 80